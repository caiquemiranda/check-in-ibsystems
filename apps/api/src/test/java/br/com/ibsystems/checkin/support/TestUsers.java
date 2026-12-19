package br.com.ibsystems.checkin.support;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.com.ibsystems.checkin.auth.Role;
import br.com.ibsystems.checkin.auth.User;
import br.com.ibsystems.checkin.auth.UserRepository;
import com.jayway.jsonpath.JsonPath;
import java.time.Instant;
import java.util.Set;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.test.web.servlet.MockMvc;

@Component
public class TestUsers {

    public static final String PASSWORD = "Senha@Forte123";

    private final MockMvc mvc;
    private final UserRepository users;
    private final PasswordEncoder passwordEncoder;

    TestUsers(MockMvc mvc, UserRepository users, PasswordEncoder passwordEncoder) {
        this.mvc = mvc;
        this.users = users;
        this.passwordEncoder = passwordEncoder;
    }

    public String bearer(Role... roles) throws Exception {
        var cpf = TestCpf.random();
        users.save(User.create(
                cpf, null, "Usuário de Teste", passwordEncoder.encode(PASSWORD), Set.of(roles), Instant.now()));
        return bearerFor(cpf, PASSWORD);
    }

    public String bearerFor(String identifier, String password) throws Exception {
        var body = mvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"identifier\":\"%s\",\"password\":\"%s\"}".formatted(identifier, password)))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();
        return "Bearer " + JsonPath.read(body, "$.accessToken");
    }
}
