package br.com.ibsystems.checkin.location;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "employee_locations")
class Assignment {

    @Id
    private UUID id;

    @Column(name = "employee_id", nullable = false, updatable = false)
    private UUID employeeId;

    @Column(name = "work_location_id", nullable = false, updatable = false)
    private UUID workLocationId;

    @Column(name = "valid_from", nullable = false, updatable = false)
    private LocalDate validFrom;

    @Column(name = "valid_until")
    private LocalDate validUntil;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @Version
    private long version;

    protected Assignment() {}

    Assignment(UUID employeeId, UUID workLocationId, LocalDate validFrom, LocalDate validUntil, Instant now) {
        this.id = UUID.randomUUID();
        this.employeeId = employeeId;
        this.workLocationId = workLocationId;
        this.validFrom = validFrom;
        this.validUntil = validUntil;
        this.createdAt = now;
        this.updatedAt = now;
    }

    void end(LocalDate lastDay, Instant now) {
        this.validUntil = lastDay;
        this.updatedAt = now;
    }

    boolean overlaps(LocalDate from, LocalDate until) {
        var startsBeforeOtherEnds = until == null || !validFrom.isAfter(until);
        var endsAfterOtherStarts = validUntil == null || !validUntil.isBefore(from);
        return startsBeforeOtherEnds && endsAfterOtherStarts;
    }

    boolean isActiveOn(LocalDate date) {
        return !date.isBefore(validFrom) && (validUntil == null || !date.isAfter(validUntil));
    }

    UUID getId() {
        return id;
    }

    UUID getEmployeeId() {
        return employeeId;
    }

    UUID getWorkLocationId() {
        return workLocationId;
    }

    LocalDate getValidFrom() {
        return validFrom;
    }

    LocalDate getValidUntil() {
        return validUntil;
    }
}
