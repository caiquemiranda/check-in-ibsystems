package br.com.ibsystems.checkin.company;

import br.com.ibsystems.checkin.shared.domain.ActivityStatus;
import br.com.ibsystems.checkin.shared.validation.Cnpj;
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
@Table(name = "establishments")
class Establishment {

    @Id
    private UUID id;

    @Column(name = "company_id", nullable = false, updatable = false)
    private UUID companyId;

    @Column(nullable = false, length = 120)
    private String name;

    @Column(length = 14)
    private String cnpj;

    @Column(name = "address_line", nullable = false, length = 200)
    private String addressLine;

    @Column(nullable = false, length = 100)
    private String city;

    @Column(nullable = false, length = 2)
    private String state;

    @Column(name = "postal_code", length = 8)
    private String postalCode;

    @Column(name = "time_zone", nullable = false, length = 64)
    private String timeZone;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private ActivityStatus status;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @Version
    private long version;

    protected Establishment() {}

    Establishment(UUID companyId, EstablishmentData data, Instant now) {
        this.id = UUID.randomUUID();
        this.companyId = companyId;
        this.createdAt = now;
        update(data, ActivityStatus.ACTIVE, now);
    }

    void update(EstablishmentData data, ActivityStatus status, Instant now) {
        this.name = data.name().strip();
        this.cnpj = data.cnpj() == null || data.cnpj().isBlank() ? null : Cnpj.normalize(data.cnpj());
        this.addressLine = data.addressLine().strip();
        this.city = data.city().strip();
        this.state = data.state().toUpperCase();
        this.postalCode = data.postalCode() == null || data.postalCode().isBlank()
                ? null
                : data.postalCode().replaceAll("\\D", "");
        this.timeZone = data.timeZone();
        this.status = status;
        this.updatedAt = now;
    }

    UUID getId() {
        return id;
    }

    UUID getCompanyId() {
        return companyId;
    }

    String getName() {
        return name;
    }

    String getCnpj() {
        return cnpj;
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

    String getPostalCode() {
        return postalCode;
    }

    String getTimeZone() {
        return timeZone;
    }

    ActivityStatus getStatus() {
        return status;
    }

    record EstablishmentData(
            String name,
            String cnpj,
            String addressLine,
            String city,
            String state,
            String postalCode,
            String timeZone) {}
}
