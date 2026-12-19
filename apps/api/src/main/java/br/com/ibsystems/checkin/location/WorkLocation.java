package br.com.ibsystems.checkin.location;

import br.com.ibsystems.checkin.shared.domain.ActivityStatus;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Locale;
import java.util.UUID;

@Entity
@Table(name = "work_locations")
class WorkLocation {

    @Id
    private UUID id;

    @Column(name = "client_id", nullable = false, updatable = false)
    private UUID clientId;

    @Column(nullable = false, length = 120)
    private String name;

    @Column(name = "address_line", nullable = false, length = 200)
    private String addressLine;

    @Column(nullable = false, length = 100)
    private String city;

    @Column(nullable = false, length = 2)
    private String state;

    @Column(nullable = false, precision = 9, scale = 6)
    private BigDecimal latitude;

    @Column(nullable = false, precision = 9, scale = 6)
    private BigDecimal longitude;

    @Column(name = "radius_meters", nullable = false)
    private int radiusMeters;

    @Column(name = "valid_from", nullable = false)
    private LocalDate validFrom;

    @Column(name = "valid_until")
    private LocalDate validUntil;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private ActivityStatus status;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @Version
    private long version;

    protected WorkLocation() {}

    WorkLocation(UUID clientId, WorkLocationData data, Instant now) {
        this.id = UUID.randomUUID();
        this.clientId = clientId;
        this.createdAt = now;
        update(data, ActivityStatus.ACTIVE, now);
    }

    void update(WorkLocationData data, ActivityStatus status, Instant now) {
        this.name = data.name().strip();
        this.addressLine = data.addressLine().strip();
        this.city = data.city().strip();
        this.state = data.state().toUpperCase(Locale.ROOT);
        this.latitude = data.latitude().setScale(6, RoundingMode.HALF_UP);
        this.longitude = data.longitude().setScale(6, RoundingMode.HALF_UP);
        this.radiusMeters = data.radiusMeters();
        this.validFrom = data.validFrom();
        this.validUntil = data.validUntil();
        this.status = status;
        this.updatedAt = now;
    }

    UUID getId() {
        return id;
    }

    UUID getClientId() {
        return clientId;
    }

    String getName() {
        return name;
    }

    String getAddressLine() {
        return addressLine;
    }

    String getCity() {
        return city;
    }

    String getState() {
        return state;
    }

    BigDecimal getLatitude() {
        return latitude;
    }

    BigDecimal getLongitude() {
        return longitude;
    }

    int getRadiusMeters() {
        return radiusMeters;
    }

    LocalDate getValidFrom() {
        return validFrom;
    }

    LocalDate getValidUntil() {
        return validUntil;
    }

    ActivityStatus getStatus() {
        return status;
    }

    record WorkLocationData(
            String name,
            String addressLine,
            String city,
            String state,
            BigDecimal latitude,
            BigDecimal longitude,
            int radiusMeters,
            LocalDate validFrom,
            LocalDate validUntil) {}
}
