package br.com.ibsystems.checkin.auth;

import static org.assertj.core.api.Assertions.assertThat;

import br.com.ibsystems.checkin.support.IntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.TestPropertySource;

@IntegrationTest
@TestPropertySource(
        properties = {
            "checkin.bootstrap.admin.cpf=111.444.777-35",
            "checkin.bootstrap.admin.name=Administrador Inicial",
            "checkin.bootstrap.admin.password=Senha@Forte123"
        })
class UserPersistenceIntegrationTest {

    @Autowired
    UserRepository users;

    @Autowired
    PasswordEncoder passwordEncoder;

    @Test
    void createsInitialAdministratorOnEmptyDatabase() {
        var admin = users.findByCpf("11144477735").orElseThrow();

        assertThat(admin.getFullName()).isEqualTo("Administrador Inicial");
        assertThat(admin.getRoles()).containsExactly(Role.ADMIN);
        assertThat(passwordEncoder.matches("Senha@Forte123", admin.getPasswordHash()))
                .isTrue();
        assertThat(admin.getPasswordHash()).startsWith("{bcrypt}");
    }
}
