package br.com.ibsystems.checkin.auth;

import static org.hamcrest.Matchers.startsWith;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.com.ibsystems.checkin.support.IntegrationTest;
import br.com.ibsystems.checkin.support.TestCpf;
import com.jayway.jsonpath.JsonPath;
import java.time.Instant;
import java.util.Set;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@IntegrationTest
@Import(AuthorizationIntegrationTest.AdminOnlyController.class)
class AuthorizationIntegrationTest {

    private static final String PASSWORD = "Senha@Forte123";

    @Autowired
    MockMvc mvc;

    @Autowired
    UserRepository users;

    @Autowired
    PasswordEncoder passwordEncoder;

    @Test
    void returnsAuthenticatedUser() throws Exception {
        var cpf = createUser(Role.EMPLOYEE, Role.SUPERVISOR);

        mvc.perform(get("/api/v1/auth/me").header(HttpHeaders.AUTHORIZATION, bearer(cpf)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.cpf").value(cpf))
                .andExpect(jsonPath("$.name").value("Maria Lima"))
                .andExpect(jsonPath("$.roles[0]").value("EMPLOYEE"))
                .andExpect(jsonPath("$.roles[1]").value("SUPERVISOR"));
    }

    @Test
    void answersUnauthenticatedRequestsWithProblemDetails() throws Exception {
        mvc.perform(get("/api/v1/auth/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(header().string(HttpHeaders.WWW_AUTHENTICATE, startsWith("Bearer")))
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.code").value("unauthenticated"));
    }

    @Test
    void rejectsTamperedToken() throws Exception {
        var token = bearer(createUser(Role.EMPLOYEE));
        var tampered = token.substring(0, token.length() - 4) + "AAAA";

        mvc.perform(get("/api/v1/auth/me").header(HttpHeaders.AUTHORIZATION, tampered))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("unauthenticated"));
    }

    @Test
    void forbidsRoutesOutsideUserRoles() throws Exception {
        var employee = bearer(createUser(Role.EMPLOYEE));
        var admin = bearer(createUser(Role.ADMIN));

        mvc.perform(get("/test/admin-only").header(HttpHeaders.AUTHORIZATION, employee))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("forbidden"));
        mvc.perform(get("/test/admin-only").header(HttpHeaders.AUTHORIZATION, admin))
                .andExpect(status().isOk());
    }

    private String createUser(Role... roles) {
        var cpf = TestCpf.random();
        users.save(
                User.create(cpf, null, "Maria Lima", passwordEncoder.encode(PASSWORD), Set.of(roles), Instant.now()));
        return cpf;
    }

    private String bearer(String cpf) throws Exception {
        var body = mvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"identifier\":\"%s\",\"password\":\"%s\"}".formatted(cpf, PASSWORD)))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();
        return "Bearer " + JsonPath.read(body, "$.accessToken");
    }

    @RestController
    static class AdminOnlyController {

        @GetMapping("/test/admin-only")
        @PreAuthorize("hasRole('ADMIN')")
        String adminOnly() {
            return "ok";
        }
    }
}
