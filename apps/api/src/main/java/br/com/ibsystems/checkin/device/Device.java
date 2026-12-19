package br.com.ibsystems.checkin.device;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "devices")
class Device {

    @Id
    private UUID id;

    @Column(name = "employee_id", nullable = false, updatable = false)
    private UUID employeeId;

    @Column(name = "installation_id", nullable = false, updatable = false)
    private String installationId;

    @Column(name = "public_key", nullable = false, updatable = false)
    private String publicKey;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, updatable = false)
    private DevicePlatform platform;

    private String model;

    @Column(name = "app_version")
    private String appVersion;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private DeviceStatus status;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "last_seen_at", nullable = false)
    private Instant lastSeenAt;

    @Column(name = "approved_at")
    private Instant approvedAt;

    @Column(name = "revoked_at")
    private Instant revokedAt;

    @Version
    private long version;

    protected Device() {}

    Device(
            UUID employeeId,
            String installationId,
            String publicKey,
            DevicePlatform platform,
            String model,
            String appVersion,
            DeviceStatus status,
            Instant now) {
        this.id = UUID.randomUUID();
        this.employeeId = employeeId;
        this.installationId = installationId;
        this.publicKey = publicKey;
        this.platform = platform;
        this.model = model;
        this.appVersion = appVersion;
        this.status = status;
        this.createdAt = now;
        this.lastSeenAt = now;
        this.approvedAt = status == DeviceStatus.ACTIVE ? now : null;
    }

    void seen(String model, String appVersion, Instant now) {
        this.model = model;
        this.appVersion = appVersion;
        this.lastSeenAt = now;
    }

    void approve(Instant now) {
        this.status = DeviceStatus.ACTIVE;
        this.approvedAt = now;
    }

    void revoke(Instant now) {
        this.status = DeviceStatus.REVOKED;
        this.revokedAt = now;
    }

    UUID getId() {
        return id;
    }

    UUID getEmployeeId() {
        return employeeId;
    }

    String getInstallationId() {
        return installationId;
    }

    String getPublicKey() {
        return publicKey;
    }

    DevicePlatform getPlatform() {
        return platform;
    }

    String getModel() {
        return model;
    }

    String getAppVersion() {
        return appVersion;
    }

    DeviceStatus getStatus() {
        return status;
    }

    Instant getCreatedAt() {
        return createdAt;
    }

    Instant getLastSeenAt() {
        return lastSeenAt;
    }

    Instant getApprovedAt() {
        return approvedAt;
    }

    Instant getRevokedAt() {
        return revokedAt;
    }
}
