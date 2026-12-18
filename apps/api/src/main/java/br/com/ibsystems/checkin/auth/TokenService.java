package br.com.ibsystems.checkin.auth;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Clock;
import java.util.Base64;
import java.util.HexFormat;
import java.util.UUID;
import org.springframework.security.oauth2.jose.jws.SignatureAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;

@Service
class TokenService {

    static final String ROLES_CLAIM = "roles";

    private static final int REFRESH_TOKEN_BYTES = 32;

    private final JwtEncoder jwtEncoder;
    private final RefreshTokenRepository refreshTokens;
    private final AuthProperties.Jwt properties;
    private final Clock clock;
    private final SecureRandom random = new SecureRandom();

    TokenService(JwtEncoder jwtEncoder, RefreshTokenRepository refreshTokens, AuthProperties properties, Clock clock) {
        this.jwtEncoder = jwtEncoder;
        this.refreshTokens = refreshTokens;
        this.properties = properties.jwt();
        this.clock = clock;
    }

    TokenPair issue(User user) {
        return issue(user, UUID.randomUUID()).pair();
    }

    Issued issue(User user, UUID familyId) {
        var now = clock.instant();
        var claims = JwtClaimsSet.builder()
                .issuer(properties.issuer())
                .subject(user.getId().toString())
                .id(UUID.randomUUID().toString())
                .issuedAt(now)
                .expiresAt(now.plus(properties.accessTokenTtl()))
                .claim("name", user.getFullName())
                .claim(
                        ROLES_CLAIM,
                        user.getRoles().stream().map(Role::name).sorted().toList())
                .build();
        var header = JwsHeader.with(SignatureAlgorithm.RS256).build();
        var accessToken =
                jwtEncoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();

        var rawRefreshToken = newRefreshToken();
        var refreshToken = refreshTokens.save(new RefreshToken(
                user.getId(), familyId, hash(rawRefreshToken), now, now.plus(properties.refreshTokenTtl())));

        var pair = new TokenPair(
                accessToken, rawRefreshToken, properties.accessTokenTtl().toSeconds());
        return new Issued(pair, refreshToken);
    }

    static String hash(String rawToken) {
        try {
            var digest = MessageDigest.getInstance("SHA-256").digest(rawToken.getBytes(StandardCharsets.US_ASCII));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    private String newRefreshToken() {
        var bytes = new byte[REFRESH_TOKEN_BYTES];
        random.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    record Issued(TokenPair pair, RefreshToken refreshToken) {}
}
