package br.com.ibsystems.checkin.employee;

import br.com.ibsystems.checkin.shared.domain.ActivityStatus;
import java.util.Collection;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

public interface EmployeeDirectory {

    Optional<EmployeeReference> find(UUID employeeId);

    Map<UUID, EmployeeReference> findAll(Collection<UUID> employeeIds);

    Optional<EmployeeReference> findByUserId(UUID userId);

    record EmployeeReference(
            UUID id,
            UUID userId,
            UUID establishmentId,
            String fullName,
            String cpf,
            String pis,
            String registration,
            ActivityStatus status) {}
}
