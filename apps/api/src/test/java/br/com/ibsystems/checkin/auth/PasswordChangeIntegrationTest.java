package br.com.ibsystems.checkin.auth;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.com.ibsystems.checkin.support.IntegrationTest;
import br.com.ibsystems.checkin.support.TestCpf;
import com.jayway.jsonpath.JsonPath;
import java.time.Instant;
import java.util.Set;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

@IntegrationTest
class PasswordChangeIntegrationTest {

    private static final String PASSWORD = "Senha@Forte123";
    private static final String NEW_PASSWORD = "NovaSenha2027";

    @Autowired
    MockMvc mvc;

    @Autowired
    UserRepository users;

    @Autowired
    PasswordEncoder passwordEncoder;

    private String cpf;

    @BeforeEach
    void createUser() {
        cpf = TestCpf.random();
        users.save(User.create(
                cpf, null, "Ana Costa", passwordEncoder.encode(PASSWORD), Set.of(Role.EMPLOYEE), Instant.now()));
    }

    @Test
    void changesPasswordAndEndsOtherSessions() throws Exception {
        var otherSession = login(PASSWORD);
        var session = login(PASSWORD);

        changePassword(session, PASSWORD, NEW_PASSWORD)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").isString());

        refresh(JsonPath.read(otherSession, "$.refreshToken")).andExpect(status().isUnauthorized());
        loginRequest(PASSWORD).andExpect(status().isUnauthorized());
        loginRequest(NEW_PASSWORD).andExpect(status().isOk());
    }

    @Test
    void rejectsWrongCurrentPassword() throws Exception {
        changePassword(login(PASSWORD), "incorreta", NEW_PASSWORD)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("invalid_current_password"));
    }

    @Test
    void rejectsWeakPasswordWithViolations() throws Exception {
        changePassword(login(PASSWORD), PASSWORD, "fraca")
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.code").value("weak_password"))
                .andExpect(jsonPath("$.violations").isArray());
    }

    @Test
    void requiresAuthentication() throws Exception {
        mvc.perform(post("/api/v1/auth/password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"currentPassword\":\"a\",\"newPassword\":\"b\"}"))
                .andExpect(status().isUnauthorized());
    }

    private ResultActions changePassword(String session, String current, String next) throws Exception {
        String accessToken = JsonPath.read(session, "$.accessToken");
        return mvc.perform(post("/api/v1/auth/password")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + accessToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"currentPassword\":\"%s\",\"newPassword\":\"%s\"}".formatted(current, next)));
    }

    private String login(String password) throws Exception {
        return loginRequest(password)
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();
    }

    private ResultActions loginRequest(String password) throws Exception {
        return mvc.perform(post("/api/v1/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"identifier\":\"%s\",\"password\":\"%s\"}".formatted(cpf, password)));
    }

    private ResultActions refresh(String refreshToken) throws Exception {
        return mvc.perform(post("/api/v1/auth/refresh")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"refreshToken\":\"%s\"}".formatted(refreshToken)));
    }
}
