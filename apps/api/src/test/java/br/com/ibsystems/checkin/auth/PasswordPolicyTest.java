package br.com.ibsystems.checkin.auth;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;
import java.util.Set;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

class PasswordPolicyTest {

    private final User user =
            User.create("52998224725", "M1001", "Carlos Souza", "hash", Set.of(Role.EMPLOYEE), Instant.now());

    @Test
    void acceptsStrongPassword() {
        assertThat(PasswordPolicy.violations("Campo2026seguro", user)).isEmpty();
    }

    @ParameterizedTest
    @ValueSource(strings = {"curta1", "somenteletras", "1234567890", "x52998224725", "529.982.247-25a", "abcM1001xyz"})
    void rejectsWeakPasswords(String password) {
        assertThat(PasswordPolicy.violations(password, user)).isNotEmpty();
    }

    @Test
    void rejectsOverlyLongPassword() {
        assertThat(PasswordPolicy.violations("a1".repeat(65), user)).isNotEmpty();
    }
}
