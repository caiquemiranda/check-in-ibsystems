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
@Table(name = "companies")
class Company {

    @Id
    private UUID id;

    @Column(name = "legal_name", nullable = false, length = 160)
    private String legalName;

    @Column(name = "trade_name", length = 160)
    private String tradeName;

    @Column(nullable = false, length = 14)
    private String cnpj;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private ActivityStatus status;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @Version
    private long version;

    protected Company() {}

    Company(String legalName, String tradeName, String cnpj, Instant now) {
        this.id = UUID.randomUUID();
        this.cnpj = Cnpj.normalize(cnpj);
        this.status = ActivityStatus.ACTIVE;
        this.createdAt = now;
        update(legalName, tradeName, ActivityStatus.ACTIVE, now);
    }

    void update(String legalName, String tradeName, ActivityStatus status, Instant now) {
        this.legalName = legalName.strip();
        this.tradeName = tradeName == null || tradeName.isBlank() ? null : tradeName.strip();
        this.status = status;
        this.updatedAt = now;
    }

    UUID getId() {
        return id;
    }

    String getLegalName() {
        return legalName;
    }

    String getTradeName() {
        return tradeName;
    }

    String getCnpj() {
        return cnpj;
    }

    ActivityStatus getStatus() {
        return status;
    }
}
