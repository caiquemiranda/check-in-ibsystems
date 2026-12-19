package br.com.ibsystems.checkin.location;

import java.util.UUID;

public interface Geofence {

    GeofenceResult evaluate(UUID workLocationId, double latitude, double longitude);

    record GeofenceResult(UUID workLocationId, double distanceMeters, int radiusMeters, boolean inside) {}
}
