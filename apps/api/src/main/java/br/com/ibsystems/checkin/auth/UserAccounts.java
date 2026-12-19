package br.com.ibsystems.checkin.auth;

import br.com.ibsystems.checkin.shared.validation.Cpf;
import br.com.ibsystems.checkin.shared.web.BusinessRuleException;
import java.time.Clock;
import java.util.Set;
import java.util.UUID;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserAccounts {

    private final UserRepository users;
    private final RefreshTokenRepository refreshTokens;
    private final PasswordEncoder passwordEncoder;
    private final Clock clock;

    UserAccounts(
            UserRepository users, RefreshTokenRepository refreshTokens, PasswordEncoder passwordEncoder, Clock clock) {
        this.users = users;
        this.refreshTokens = refreshTokens;
        this.passwordEncoder = passwordEncoder;
        this.clock = clock;
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public UUID createEmployeeAccount(String cpf, String registration, String fullName, String initialPassword) {
        if (users.existsByCpf(Cpf.normalize(cpf))) {
            throw BusinessRuleException.conflict("duplicate_cpf", "Já existe um usuário com este CPF.");
        }
        if (users.existsByRegistration(registration)) {
            throw duplicateRegistration();
        }
        var user = User.create(cpf, registration, fullName, "", Set.of(Role.EMPLOYEE), clock.instant());
        applyPassword(user, initialPassword);
        return users.save(user).getId();
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void updateProfile(UUID userId, String fullName, String registration) {
        if (users.existsByRegistrationAndIdNot(registration, userId)) {
            throw duplicateRegistration();
        }
        find(userId).updateProfile(fullName, registration, clock.instant());
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void setActive(UUID userId, boolean active) {
        var user = find(userId);
        var now = clock.instant();
        if (active) {
            user.activate(now);
        } else {
            user.deactivate(now);
            refreshTokens.revokeAllForUser(userId, now);
        }
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void endSessions(UUID userId) {
        refreshTokens.revokeAllForUser(userId, clock.instant());
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void resetPassword(UUID userId, String newPassword) {
        var user = find(userId);
        applyPassword(user, newPassword);
        refreshTokens.revokeAllForUser(userId, clock.instant());
    }

    private void applyPassword(User user, String password) {
        var violations = PasswordPolicy.violations(password, user);
        if (!violations.isEmpty()) {
            throw new WeakPasswordException(violations);
        }
        user.changePassword(passwordEncoder.encode(password), clock.instant());
    }

    private User find(UUID userId) {
        return users.findById(userId).orElseThrow(() -> new IllegalStateException("User not found: " + userId));
    }

    private static BusinessRuleException duplicateRegistration() {
        return BusinessRuleException.conflict("duplicate_registration", "Já existe um usuário com esta matrícula.");
    }
}
