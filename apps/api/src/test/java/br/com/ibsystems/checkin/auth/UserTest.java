package br.com.ibsystems.checkin.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatIllegalArgumentException;

import java.time.Duration;
import java.time.Instant;
import java.util.Set;
import org.junit.jupiter.api.Test;

class UserTest {

    private static final Instant NOW = Instant.parse("2026-12-17T10:00:00Z");
    private static final Duration LOCK = Duration.ofMinutes(15);

    private User newUser() {
        return User.create("529.982.247-25", "1001", "Carlos Souza", "hash", Set.of(Role.EMPLOYEE), NOW);
    }

    @Test
    void storesNormalizedCpf() {
        assertThat(newUser().getCpf()).isEqualTo("52998224725");
    }

    @Test
    void rejectsInvalidCpf() {
        assertThatIllegalArgumentException()
                .isThrownBy(() -> User.create("12345678900", null, "Nome", "hash", Set.of(Role.EMPLOYEE), NOW));
    }

    @Test
    void requiresAtLeastOneRole() {
        assertThatIllegalArgumentException()
                .isThrownBy(() -> User.create("52998224725", null, "Nome", "hash", Set.of(), NOW));
    }

    @Test
    void locksAfterReachingMaximumFailedAttempts() {
        var user = newUser();

        for (int i = 0; i < 4; i++) {
            user.registerFailedLogin(NOW, 5, LOCK);
        }
        assertThat(user.canAuthenticate(NOW)).isTrue();

        user.registerFailedLogin(NOW, 5, LOCK);

        assertThat(user.isLocked(NOW)).isTrue();
        assertThat(user.canAuthenticate(NOW.plus(Duration.ofMinutes(14)))).isFalse();
        assertThat(user.canAuthenticate(NOW.plus(LOCK))).isTrue();
    }

    @Test
    void successfulLoginResetsFailures() {
        var user = newUser();
        user.registerFailedLogin(NOW, 5, LOCK);

        user.registerSuccessfulLogin(NOW);

        assertThat(user.getFailedLoginAttempts()).isZero();
        assertThat(user.getLastLoginAt()).isEqualTo(NOW);
    }

    @Test
    void inactiveUserCannotAuthenticate() {
        var user = newUser();

        user.deactivate(NOW);

        assertThat(user.canAuthenticate(NOW)).isFalse();
    }
}
