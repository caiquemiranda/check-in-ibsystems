package br.com.ibsystems.checkin.punch;

import jakarta.persistence.Column;
import jakarta.persistence.Convert;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.EnumSet;
import java.util.Set;
import java.util.UUID;
import org.hibernate.annotations.Immutable;

@Entity
@Immutable
@Table(name = "time_punches")
class TimePunch {

    @Id
    private UUID id;

    @Column(name = "establishment_id", nullable = false)
    private UUID establishmentId;

    @Column(nullable = false)
    private long nsr;

    @Column(name = "employee_id", nullable = false)
    private UUID employeeId;

    @Column(name = "device_id")
    private UUID deviceId;

    @Column(name = "event_id", nullable = false)
    private UUID eventId;

    @Column(name = "punched_at", nullable = false)
    private Instant punchedAt;

    @Column(name = "local_date_time", nullable = false)
    private LocalDateTime localDateTime;

    @Column(name = "time_zone", nullable = false)
    private String timeZone;

    @Column(name = "captured_at", nullable = false)
    private Instant capturedAt;

    @Column(name = "received_at", nullable = false)
    private Instant receivedAt;

    private BigDecimal latitude;

    private BigDecimal longitude;

    @Column(name = "accuracy_meters")
    private BigDecimal accuracyMeters;

    @Enumerated(EnumType.STRING)
    @Column(name = "location_status", nullable = false)
    private LocationStatus locationStatus;

    @Column(name = "work_location_id")
    private UUID workLocationId;

    @Column(name = "distance_meters")
    private BigDecimal distanceMeters;

    @Column(name = "inside_geofence")
    private Boolean insideGeofence;

    @Column(nullable = false)
    private boolean offline;

    @Column(name = "trusted_time")
    private Instant trustedTime;

    private String signature;

    @Column(name = "signature_valid", nullable = false)
    private boolean signatureValid;

    @Convert(converter = PunchFlagsConverter.class)
    @Column(nullable = false)
    private Set<PunchFlag> flags;

    @Column(nullable = false)
    private boolean flagged;

    @Column(name = "risk_score", insertable = false, updatable = false)
    private int riskScore;

    @Column(name = "previous_hash", nullable = false)
    private String previousHash;

    @Column(nullable = false)
    private String hash;

    protected TimePunch() {}

    TimePunch(PunchRecord record, long nsr, String previousHash) {
        this.id = UUID.randomUUID();
        this.establishmentId = record.establishmentId();
        this.nsr = nsr;
        this.employeeId = record.employeeId();
        this.deviceId = record.deviceId();
        this.eventId = record.eventId();
        this.punchedAt = record.punchedAt();
        this.localDateTime = record.localDateTime();
        this.timeZone = record.timeZone();
        this.capturedAt = record.capturedAt();
        this.receivedAt = record.receivedAt();
        this.latitude = record.latitude();
        this.longitude = record.longitude();
        this.accuracyMeters = record.accuracyMeters();
        this.locationStatus = record.locationStatus();
        this.workLocationId = record.workLocationId();
        this.distanceMeters = record.distanceMeters();
        this.insideGeofence = record.insideGeofence();
        this.offline = record.offline();
        this.trustedTime = record.trustedTime();
        this.signature = record.signature();
        this.signatureValid = record.signatureValid();
        this.flags = record.flags().isEmpty() ? EnumSet.noneOf(PunchFlag.class) : EnumSet.copyOf(record.flags());
        this.flagged = !this.flags.isEmpty();
        this.previousHash = previousHash;
        this.hash = PunchHash.of(this);
    }

    UUID getId() {
        return id;
    }

    UUID getEstablishmentId() {
        return establishmentId;
    }

    long getNsr() {
        return nsr;
    }

    UUID getEmployeeId() {
        return employeeId;
    }

    UUID getDeviceId() {
        return deviceId;
    }

    UUID getEventId() {
        return eventId;
    }

    Instant getPunchedAt() {
        return punchedAt;
    }

    LocalDateTime getLocalDateTime() {
        return localDateTime;
    }

    String getTimeZone() {
        return timeZone;
    }

    Instant getCapturedAt() {
        return capturedAt;
    }

    Instant getReceivedAt() {
        return receivedAt;
    }

    BigDecimal getLatitude() {
        return latitude;
    }

    BigDecimal getLongitude() {
        return longitude;
    }

    BigDecimal getAccuracyMeters() {
        return accuracyMeters;
    }

    LocationStatus getLocationStatus() {
        return locationStatus;
    }

    UUID getWorkLocationId() {
        return workLocationId;
    }

    BigDecimal getDistanceMeters() {
        return distanceMeters;
    }

    Boolean getInsideGeofence() {
        return insideGeofence;
    }

    boolean isOffline() {
        return offline;
    }

    Instant getTrustedTime() {
        return trustedTime;
    }

    String getSignature() {
        return signature;
    }

    boolean isSignatureValid() {
        return signatureValid;
    }

    Set<PunchFlag> getFlags() {
        return flags;
    }

    int getRiskScore() {
        return riskScore;
    }

    String getPreviousHash() {
        return previousHash;
    }

    String getHash() {
        return hash;
    }

    record PunchRecord(
            UUID establishmentId,
            UUID employeeId,
            UUID deviceId,
            UUID eventId,
            Instant punchedAt,
            LocalDateTime localDateTime,
            String timeZone,
            Instant capturedAt,
            Instant receivedAt,
            BigDecimal latitude,
            BigDecimal longitude,
            BigDecimal accuracyMeters,
            LocationStatus locationStatus,
            UUID workLocationId,
            BigDecimal distanceMeters,
            Boolean insideGeofence,
            boolean offline,
            Instant trustedTime,
            String signature,
            boolean signatureValid,
            Set<PunchFlag> flags) {}
}
