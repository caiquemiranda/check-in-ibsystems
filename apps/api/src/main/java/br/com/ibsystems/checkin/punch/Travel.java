package br.com.ibsystems.checkin.punch;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;

final class Travel {

    static final double MIN_DISTANCE_METERS = 2_000;
    static final double MAX_SPEED_KMH = 150;
    private static final double EARTH_RADIUS_METERS = 6_371_008.8;

    private Travel() {}

    static boolean improbable(
            BigDecimal fromLatitude,
            BigDecimal fromLongitude,
            Instant fromTime,
            BigDecimal toLatitude,
            BigDecimal toLongitude,
            Instant toTime) {
        var meters = distanceMeters(
                fromLatitude.doubleValue(),
                fromLongitude.doubleValue(),
                toLatitude.doubleValue(),
                toLongitude.doubleValue());
        if (meters < MIN_DISTANCE_METERS) {
            return false;
        }
        var seconds = Math.abs(Duration.between(fromTime, toTime).toSeconds());
        return seconds == 0 || meters / seconds * 3.6 > MAX_SPEED_KMH;
    }

    static double distanceMeters(double lat1, double lng1, double lat2, double lng2) {
        var dLat = Math.toRadians(lat2 - lat1);
        var dLng = Math.toRadians(lng2 - lng1);
        var a = Math.pow(Math.sin(dLat / 2), 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2)) * Math.pow(Math.sin(dLng / 2), 2);
        return 2 * EARTH_RADIUS_METERS * Math.asin(Math.sqrt(a));
    }
}
