package br.com.ibsystems.checkin.auth;

import br.com.ibsystems.checkin.shared.validation.Cpf;
import java.time.Clock;
import java.util.Optional;
import java.util.UUID;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthenticationService {

    private final UserRepository users;
    private final RefreshTokenRepository refreshTokens;
    private final TokenService tokens;
    private final PasswordEncoder passwordEncoder;
    private final AuthProperties.Login loginPolicy;
    private final Clock clock;
    private final String unknownUserHash;

    AuthenticationService(
            UserRepository users,
            RefreshTokenRepository refreshTokens,
            TokenService tokens,
            PasswordEncoder passwordEncoder,
            AuthProperties properties,
            Clock clock) {
        this.users = users;
        this.refreshTokens = refreshTokens;
        this.tokens = tokens;
        this.passwordEncoder = passwordEncoder;
        this.loginPolicy = properties.login();
        this.clock = clock;
        this.unknownUserHash = passwordEncoder.encode("unknown-user");
    }

    @Transactional(noRollbackFor = InvalidCredentialsException.class)
    public TokenPair login(String identifier, String password) {
        var now = clock.instant();
        var user = findByIdentifier(identifier).orElse(null);
        if (user == null) {
            passwordEncoder.matches(password, unknownUserHash);
            throw new InvalidCredentialsException();
        }
        if (!user.canAuthenticate(now)) {
            throw new InvalidCredentialsException();
        }
        if (!passwordEncoder.matches(password, user.getPasswordHash())) {
            user.registerFailedLogin(now, loginPolicy.maxAttempts(), loginPolicy.lockDuration());
            throw new InvalidCredentialsException();
        }
        user.registerSuccessfulLogin(now);
        return tokens.issue(user);
    }

    @Transactional(noRollbackFor = InvalidRefreshTokenException.class)
    public TokenPair refresh(String rawRefreshToken) {
        var now = clock.instant();
        var current = refreshTokens
                .findByTokenHash(TokenService.hash(rawRefreshToken))
                .orElseThrow(InvalidRefreshTokenException::new);
        if (current.isRevoked()) {
            refreshTokens.revokeFamily(current.getFamilyId(), now);
            throw new InvalidRefreshTokenException();
        }
        if (!current.isActive(now)) {
            throw new InvalidRefreshTokenException();
        }
        var user = users.findById(current.getUserId())
                .filter(candidate -> candidate.canAuthenticate(now))
                .orElseThrow(InvalidRefreshTokenException::new);

        var issued = tokens.issue(user, current.getFamilyId());
        current.replaceWith(issued.refreshToken(), now);
        return issued.pair();
    }

    @Transactional
    public void logout(String rawRefreshToken) {
        refreshTokens
                .findByTokenHash(TokenService.hash(rawRefreshToken))
                .ifPresent(token -> refreshTokens.revokeFamily(token.getFamilyId(), clock.instant()));
    }

    @Transactional
    public TokenPair changePassword(UUID userId, String currentPassword, String newPassword) {
        var now = clock.instant();
        var user = users.findById(userId).orElseThrow(InvalidCredentialsException::new);
        if (!passwordEncoder.matches(currentPassword, user.getPasswordHash())) {
            throw new InvalidCurrentPasswordException();
        }
        var violations = PasswordPolicy.violations(newPassword, user);
        if (!violations.isEmpty()) {
            throw new WeakPasswordException(violations);
        }
        user.changePassword(passwordEncoder.encode(newPassword), now);
        refreshTokens.revokeAllForUser(user.getId(), now);
        return tokens.issue(user);
    }

    private Optional<User> findByIdentifier(String identifier) {
        if (identifier == null || identifier.isBlank()) {
            return Optional.empty();
        }
        if (Cpf.isValid(identifier)) {
            var byCpf = users.findByCpf(Cpf.normalize(identifier));
            if (byCpf.isPresent()) {
                return byCpf;
            }
        }
        return users.findByRegistration(identifier.trim());
    }
}
