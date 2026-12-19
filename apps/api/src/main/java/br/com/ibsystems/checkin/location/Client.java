package br.com.ibsystems.checkin.location;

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
@Table(name = "clients")
class Client {

    @Id
    private UUID id;

    @Column(nullable = false, length = 160)
    private String name;

    @Column(length = 14)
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

    protected Client() {}

    Client(String name, String cnpj, Instant now) {
        this.id = UUID.randomUUID();
        this.createdAt = now;
        update(name, cnpj, ActivityStatus.ACTIVE, now);
    }

    void update(String name, String cnpj, ActivityStatus status, Instant now) {
        this.name = name.strip();
        this.cnpj = cnpj == null || cnpj.isBlank() ? null : Cnpj.normalize(cnpj);
        this.status = status;
        this.updatedAt = now;
    }

    UUID getId() {
        return id;
    }

    String getName() {
        return name;
    }

    String getCnpj() {
        return cnpj;
    }

    ActivityStatus getStatus() {
        return status;
    }
}
