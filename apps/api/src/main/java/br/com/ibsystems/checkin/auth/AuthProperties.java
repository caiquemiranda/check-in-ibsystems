package br.com.ibsystems.checkin.auth;

import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;
import org.springframework.core.io.Resource;

@ConfigurationProperties("checkin.security")
record AuthProperties(@DefaultValue Jwt jwt, @DefaultValue Login login) {

    record Jwt(
            @DefaultValue("checkin-ibsystems") String issuer,
            @DefaultValue("15m") Duration accessTokenTtl,
            @DefaultValue("30d") Duration refreshTokenTtl,
            Resource privateKey,
            Resource publicKey) {

        boolean hasKeyPair() {
            return privateKey != null && publicKey != null;
        }
    }

    record Login(
            @DefaultValue("5") int maxAttempts,
            @DefaultValue("15m") Duration lockDuration) {}
}
