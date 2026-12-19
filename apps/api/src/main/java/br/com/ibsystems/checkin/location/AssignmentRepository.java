package br.com.ibsystems.checkin.location;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

interface AssignmentRepository extends JpaRepository<Assignment, UUID> {

    List<Assignment> findByEmployeeIdOrderByValidFromDesc(UUID employeeId);

    List<Assignment> findByWorkLocationIdOrderByValidFromDesc(UUID workLocationId);

    List<Assignment> findByEmployeeIdAndWorkLocationId(UUID employeeId, UUID workLocationId);
}
