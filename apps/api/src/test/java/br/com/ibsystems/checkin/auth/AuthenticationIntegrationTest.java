package br.com.ibsystems.checkin.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.com.ibsystems.checkin.support.IntegrationTest;
import br.com.ibsystems.checkin.support.TestCpf;
import com.jayway.jsonpath.JsonPath;
import java.time.Instant;
import java.util.Set;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

@IntegrationTest
class AuthenticationIntegrationTest {

    private static final String PASSWORD = "Senha@Forte123";

    @Autowired
    MockMvc mvc;

    @Autowired
    UserRepository users;

    @Autowired
    PasswordEncoder passwordEncoder;

    private String cpf;
    private String registration;

    @BeforeEach
    void createUser() {
        cpf = TestCpf.random();
        registration = "M" + UUID.randomUUID().toString().substring(0, 8);
        users.save(User.create(
                cpf,
                registration,
                "Carlos Souza",
                passwordEncoder.encode(PASSWORD),
                Set.of(Role.EMPLOYEE),
                Instant.now()));
    }

    @Test
    void authenticatesWithFormattedCpf() throws Exception {
        var formatted = "%s.%s.%s-%s"
                .formatted(cpf.substring(0, 3), cpf.substring(3, 6), cpf.substring(6, 9), cpf.substring(9));

        login(formatted, PASSWORD)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").isString())
                .andExpect(jsonPath("$.refreshToken").isString())
                .andExpect(jsonPath("$.tokenType").value("Bearer"))
                .andExpect(jsonPath("$.expiresIn").value(900));
    }

    @Test
    void authenticatesWithRegistration() throws Exception {
        login(registration, PASSWORD).andExpect(status().isOk());
    }

    @Test
    void authenticatesWithARegistrationThatLooksLikeACpf() throws Exception {
        var cpfLikeRegistration = "R" + TestCpf.random();
        users.save(User.create(
                TestCpf.random(),
                cpfLikeRegistration,
                "Ana Ribeiro",
                passwordEncoder.encode(PASSWORD),
                Set.of(Role.EMPLOYEE),
                Instant.now()));

        login(cpfLikeRegistration, PASSWORD).andExpect(status().isOk());
    }

    @Test
    void rejectsWrongPasswordWithoutRevealingAccount() throws Exception {
        login(cpf, "senha-errada")
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("invalid_credentials"));
        login(TestCpf.random(), PASSWORD)
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("invalid_credentials"));
    }

    @Test
    void locksAccountAfterRepeatedFailures() throws Exception {
        for (int i = 0; i < 5; i++) {
            login(cpf, "senha-errada").andExpect(status().isUnauthorized());
        }

        login(cpf, PASSWORD).andExpect(status().isUnauthorized());
        assertThat(users.findByCpf(cpf).orElseThrow().isLocked(Instant.now())).isTrue();
    }

    @Test
    void rotatesRefreshTokenAndRevokesFamilyOnReuse() throws Exception {
        var first = refreshTokenOf(login(cpf, PASSWORD));

        var second = refreshTokenOf(refresh(first).andExpect(status().isOk()));
        assertThat(second).isNotEqualTo(first);

        refresh(first)
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("invalid_refresh_token"));
        refresh(second).andExpect(status().isUnauthorized());
    }

    @Test
    void logoutRevokesRefreshToken() throws Exception {
        var token = refreshTokenOf(login(cpf, PASSWORD));

        mvc.perform(post("/api/v1/auth/logout")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"refreshToken\":\"%s\"}".formatted(token)))
                .andExpect(status().isNoContent());

        refresh(token).andExpect(status().isUnauthorized());
    }

    @Test
    void rejectsInvalidRequestBody() throws Exception {
        login("", "").andExpect(status().isBadRequest());
    }

    @Test
    void protectsEndpointsWithoutToken() throws Exception {
        mvc.perform(get("/api/v1/anything")).andExpect(status().isUnauthorized());
    }

    private ResultActions login(String identifier, String password) throws Exception {
        return mvc.perform(post("/api/v1/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"identifier\":\"%s\",\"password\":\"%s\"}".formatted(identifier, password)));
    }

    private ResultActions refresh(String refreshToken) throws Exception {
        return mvc.perform(post("/api/v1/auth/refresh")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"refreshToken\":\"%s\"}".formatted(refreshToken)));
    }

    private static String refreshTokenOf(ResultActions result) throws Exception {
        return JsonPath.read(result.andReturn().getResponse().getContentAsString(), "$.refreshToken");
    }
}
