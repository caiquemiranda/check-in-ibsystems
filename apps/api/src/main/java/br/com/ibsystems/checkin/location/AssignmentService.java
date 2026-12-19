package br.com.ibsystems.checkin.location;

import br.com.ibsystems.checkin.employee.EmployeeDirectory;
import br.com.ibsystems.checkin.employee.EmployeeDirectory.EmployeeReference;
import br.com.ibsystems.checkin.shared.domain.ActivityStatus;
import br.com.ibsystems.checkin.shared.web.BusinessRuleException;
import br.com.ibsystems.checkin.shared.web.ResourceNotFoundException;
import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
class AssignmentService {

    private final AssignmentRepository assignments;
    private final WorkLocationRepository locations;
    private final ClientRepository clients;
    private final EmployeeDirectory employees;
    private final Clock clock;

    AssignmentService(
            AssignmentRepository assignments,
            WorkLocationRepository locations,
            ClientRepository clients,
            EmployeeDirectory employees,
            Clock clock) {
        this.assignments = assignments;
        this.locations = locations;
        this.clients = clients;
        this.employees = employees;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    List<AssignmentView> list(UUID employeeId, UUID workLocationId) {
        if ((employeeId == null) == (workLocationId == null)) {
            throw BusinessRuleException.unprocessable(
                    "invalid_filter", "Informe o funcionário ou o local de trabalho.");
        }
        var found = employeeId != null
                ? assignments.findByEmployeeIdOrderByValidFromDesc(employeeId)
                : assignments.findByWorkLocationIdOrderByValidFromDesc(workLocationId);
        return describe(found);
    }

    @Transactional
    AssignmentView assign(UUID employeeId, UUID workLocationId, LocalDate validFrom, LocalDate validUntil) {
        var employee = employees
                .find(employeeId)
                .filter(candidate -> candidate.status() == ActivityStatus.ACTIVE)
                .orElseThrow(() -> BusinessRuleException.unprocessable(
                        "unknown_employee", "Funcionário não encontrado ou inativo."));
        var location = locations
                .findById(workLocationId)
                .filter(candidate -> candidate.getStatus() == ActivityStatus.ACTIVE)
                .orElseThrow(() -> BusinessRuleException.unprocessable(
                        "unknown_work_location", "Local de trabalho não encontrado ou inativo."));
        validatePeriod(validFrom, validUntil);
        var overlapping = assignments.findByEmployeeIdAndWorkLocationId(employeeId, workLocationId).stream()
                .anyMatch(existing -> existing.overlaps(validFrom, validUntil));
        if (overlapping) {
            throw BusinessRuleException.conflict(
                    "overlapping_assignment", "O funcionário já está vinculado a este local no período informado.");
        }
        var assignment =
                assignments.save(new Assignment(employeeId, workLocationId, validFrom, validUntil, clock.instant()));
        return view(assignment, employee, location, clientName(location));
    }

    @Transactional
    AssignmentView end(UUID id, LocalDate lastDay) {
        var assignment =
                assignments.findById(id).orElseThrow(() -> new ResourceNotFoundException("Vínculo não encontrado."));
        validatePeriod(assignment.getValidFrom(), lastDay);
        assignment.end(lastDay, clock.instant());
        return describe(List.of(assignment)).getFirst();
    }

    private List<AssignmentView> describe(List<Assignment> found) {
        var employeesById =
                employees.findAll(found.stream().map(Assignment::getEmployeeId).toList());
        Map<UUID, WorkLocation> locationsById =
                locations
                        .findAllById(found.stream()
                                .map(Assignment::getWorkLocationId)
                                .toList())
                        .stream()
                        .collect(Collectors.toMap(WorkLocation::getId, Function.identity()));
        return found.stream()
                .map(assignment -> {
                    var location = locationsById.get(assignment.getWorkLocationId());
                    return view(
                            assignment, employeesById.get(assignment.getEmployeeId()), location, clientName(location));
                })
                .toList();
    }

    private AssignmentView view(
            Assignment assignment, EmployeeReference employee, WorkLocation location, String clientName) {
        return new AssignmentView(
                assignment.getId(),
                assignment.getEmployeeId(),
                employee.fullName(),
                employee.registration(),
                assignment.getWorkLocationId(),
                location.getName(),
                clientName,
                assignment.getValidFrom(),
                assignment.getValidUntil(),
                assignment.isActiveOn(LocalDate.now(clock)));
    }

    private String clientName(WorkLocation location) {
        return clients.findById(location.getClientId()).map(Client::getName).orElse(null);
    }

    private static void validatePeriod(LocalDate from, LocalDate until) {
        if (until != null && until.isBefore(from)) {
            throw BusinessRuleException.unprocessable(
                    "invalid_period", "O fim da vigência deve ser igual ou posterior ao início.");
        }
    }

    record AssignmentView(
            UUID id,
            UUID employeeId,
            String employeeName,
            String employeeRegistration,
            UUID workLocationId,
            String workLocationName,
            String clientName,
            LocalDate validFrom,
            LocalDate validUntil,
            boolean active) {}
}
