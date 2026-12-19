package br.com.ibsystems.checkin.punch;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.Objects;

final class PunchHash {

    private PunchHash() {}

    static String of(TimePunch punch) {
        var canonical = String.join(
                "|",
                punch.getPreviousHash(),
                punch.getEstablishmentId().toString(),
                Long.toString(punch.getNsr()),
                punch.getEmployeeId().toString(),
                punch.getEventId().toString(),
                punch.getPunchedAt().toString(),
                Objects.toString(punch.getDeviceId(), ""),
                plain(punch.getLatitude()),
                plain(punch.getLongitude()),
                plain(punch.getAccuracyMeters()),
                punch.getLocationStatus().name());
        return sha256(canonical);
    }

    static String sha256(String value) {
        try {
            var digest = MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    private static String plain(BigDecimal value) {
        return value == null ? "" : value.stripTrailingZeros().toPlainString();
    }
}
