package br.com.ibsystems.checkin.punch;

import br.com.ibsystems.checkin.punch.PunchService.PunchCommand;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.StringJoiner;

final class PunchSignature {

    static final String VERSION = "v1";

    private PunchSignature() {}

    static byte[] message(PunchCommand command) {
        return canonical(command).getBytes(StandardCharsets.UTF_8);
    }

    static String canonical(PunchCommand command) {
        return new StringJoiner("|")
                .add(VERSION)
                .add(command.eventId().toString())
                .add(command.deviceId().toString())
                .add(millis(command.capturedAt()))
                .add(millis(command.trustedTime()))
                .add(command.offline() ? "1" : "0")
                .add(command.locationStatus().name())
                .add(decimal(command.latitude(), 6))
                .add(decimal(command.longitude(), 6))
                .add(decimal(command.accuracyMeters(), 1))
                .add(command.mockLocation() ? "1" : "0")
                .toString();
    }

    private static String millis(Instant instant) {
        return instant == null ? "" : Long.toString(instant.toEpochMilli());
    }

    private static String decimal(Double value, int digits) {
        return value == null
                ? ""
                : BigDecimal.valueOf(value)
                        .setScale(digits, RoundingMode.HALF_UP)
                        .toPlainString();
    }
}
