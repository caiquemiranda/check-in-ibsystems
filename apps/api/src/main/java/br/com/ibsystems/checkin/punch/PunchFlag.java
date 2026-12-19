package br.com.ibsystems.checkin.punch;

public enum PunchFlag {
    OUTSIDE_GEOFENCE,
    NO_ASSIGNMENT,
    NO_LOCATION,
    LOW_ACCURACY,
    MOCK_LOCATION,
    UNVERIFIED_DEVICE,
    CLOCK_DIVERGENCE,
    CLOCK_UNTRUSTED,
    OFFLINE,
    INVALID_SIGNATURE
}
