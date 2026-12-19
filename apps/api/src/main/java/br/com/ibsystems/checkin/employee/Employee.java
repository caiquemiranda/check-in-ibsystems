package br.com.ibsystems.checkin.employee;

import br.com.ibsystems.checkin.shared.domain.ActivityStatus;
import br.com.ibsystems.checkin.shared.validation.Cpf;
import br.com.ibsystems.checkin.shared.validation.Pis;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "employees")
class Employee {

    @Id
    private UUID id;

    @Column(name = "user_id", nullable = false, updatable = false)
    private UUID userId;

    @Column(name = "establishment_id", nullable = false)
    private UUID establishmentId;

    @Column(name = "supervisor_id")
    private UUID supervisorId;

    @Column(name = "full_name", nullable = false, length = 160)
    private String fullName;

    @Column(nullable = false, length = 11, updatable = false)
    private String cpf;

    @Column(nullable = false, length = 32)
    private String registration;

    @Column(length = 11)
    private String pis;

    @Column(name = "job_title", nullable = false, length = 100)
    private String jobTitle;

    @Column(length = 100)
    private String department;

    @Column(name = "admission_date", nullable = false)
    private LocalDate admissionDate;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private ActivityStatus status;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @Version
    private long version;

    protected Employee() {}

    Employee(UUID userId, String cpf, EmployeeData data, Instant now) {
        this.id = UUID.randomUUID();
        this.userId = userId;
        this.cpf = Cpf.normalize(cpf);
        this.createdAt = now;
        update(data, ActivityStatus.ACTIVE, now);
    }

    void update(EmployeeData data, ActivityStatus status, Instant now) {
        this.fullName = data.fullName().strip();
        this.registration = data.registration().strip();
        this.pis = data.pis() == null || data.pis().isBlank() ? null : Pis.normalize(data.pis());
        this.jobTitle = data.jobTitle().strip();
        this.department = data.department() == null || data.department().isBlank()
                ? null
                : data.department().strip();
        this.admissionDate = data.admissionDate();
        this.establishmentId = data.establishmentId();
        this.supervisorId = data.supervisorId();
        this.status = status;
        this.updatedAt = now;
    }

    UUID getId() {
        return id;
    }

    UUID getUserId() {
        return userId;
    }

    UUID getEstablishmentId() {
        return establishmentId;
    }

    UUID getSupervisorId() {
        return supervisorId;
    }

    String getFullName() {
        return fullName;
    }

    String getCpf() {
        return cpf;
    }

    String getRegistration() {
        return registration;
    }

    String getPis() {
        return pis;
    }

    String getJobTitle() {
        return jobTitle;
    }

    String getDepartment() {
        return department;
    }

    LocalDate getAdmissionDate() {
        return admissionDate;
    }

    ActivityStatus getStatus() {
        return status;
    }

    record EmployeeData(
            String fullName,
            String registration,
            String pis,
            String jobTitle,
            String department,
            LocalDate admissionDate,
            UUID establishmentId,
            UUID supervisorId) {}
}
