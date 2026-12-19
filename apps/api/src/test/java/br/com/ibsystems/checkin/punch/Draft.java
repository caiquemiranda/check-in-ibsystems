package br.com.ibsystems.checkin.punch;

import br.com.ibsystems.checkin.punch.PunchService.PunchCommand;
import java.time.Instant;
import java.util.UUID;

record Draft(
        UUID eventId,
        UUID deviceId,
        Instant capturedAt,
        Instant trustedTime,
        boolean offline,
        LocationStatus locationStatus,
        Position position,
        boolean mockLocation,
        String signature) {

    record Position(Double latitude, Double longitude, Double accuracyMeters) {}

    static Draft of(String deviceId, Position position, String status) {
        return new Draft(
                UUID.randomUUID(),
                UUID.fromString(deviceId),
                Instant.now(),
                null,
                false,
                LocationStatus.valueOf(status),
                position,
                false,
                null);
    }

    Draft eventId(UUID value) {
        return new Draft(
                value, deviceId, capturedAt, trustedTime, offline, locationStatus, position, mockLocation, signature);
    }

    Draft capturedAt(Instant value) {
        return new Draft(
                eventId, deviceId, value, trustedTime, offline, locationStatus, position, mockLocation, signature);
    }

    Draft offline(Instant trusted) {
        return new Draft(
                eventId, deviceId, capturedAt, trusted, true, locationStatus, position, mockLocation, signature);
    }

    Draft mock() {
        return new Draft(
                eventId, deviceId, capturedAt, trustedTime, offline, locationStatus, position, true, signature);
    }

    Draft signedWith(String value) {
        return new Draft(
                eventId, deviceId, capturedAt, trustedTime, offline, locationStatus, position, mockLocation, value);
    }

    PunchCommand command() {
        return new PunchCommand(
                eventId,
                deviceId,
                capturedAt,
                position == null ? null : position.latitude(),
                position == null ? null : position.longitude(),
                position == null ? null : position.accuracyMeters(),
                locationStatus,
                mockLocation,
                offline,
                trustedTime,
                signature);
    }

    String json(String signatureValue) {
        var builder = new StringBuilder("{")
                .append(field("eventId", eventId))
                .append(',')
                .append(field("deviceId", deviceId))
                .append(',')
                .append(field("capturedAt", capturedAt))
                .append(",\"locationStatus\":\"")
                .append(locationStatus)
                .append('"')
                .append(",\"mockLocation\":")
                .append(mockLocation)
                .append(",\"offline\":")
                .append(offline);
        if (trustedTime != null) {
            builder.append(',').append(field("trustedTime", trustedTime));
        }
        if (position != null) {
            builder.append(",\"latitude\":").append(position.latitude());
            builder.append(",\"longitude\":").append(position.longitude());
            builder.append(",\"accuracyMeters\":").append(position.accuracyMeters());
        }
        if (signatureValue != null) {
            builder.append(',').append(field("signature", signatureValue));
        }
        return builder.append('}').toString();
    }

    private static String field(String name, Object value) {
        return "\"" + name + "\":\"" + value + "\"";
    }
}
