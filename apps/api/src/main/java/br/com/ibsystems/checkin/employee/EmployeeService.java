package br.com.ibsystems.checkin.employee;

import br.com.ibsystems.checkin.auth.UserAccounts;
import br.com.ibsystems.checkin.company.EstablishmentDirectory;
import br.com.ibsystems.checkin.employee.Employee.EmployeeData;
import br.com.ibsystems.checkin.shared.domain.ActivityStatus;
import br.com.ibsystems.checkin.shared.validation.Pis;
import br.com.ibsystems.checkin.shared.web.BusinessRuleException;
import br.com.ibsystems.checkin.shared.web.ResourceNotFoundException;
import java.time.Clock;
import java.util.Collection;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
class EmployeeService implements EmployeeDirectory {

    private final EmployeeRepository employees;
    private final EstablishmentDirectory establishments;
    private final UserAccounts accounts;
    private final Clock clock;

    EmployeeService(
            EmployeeRepository employees, EstablishmentDirectory establishments, UserAccounts accounts, Clock clock) {
        this.employees = employees;
        this.establishments = establishments;
        this.accounts = accounts;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    Page<Employee> search(String search, UUID establishmentId, ActivityStatus status, Pageable pageable) {
        var term = search == null ? "" : search.strip();
        return employees.search(term, establishmentId, status, pageable);
    }

    @Transactional(readOnly = true)
    Employee get(UUID id) {
        return employees.findById(id).orElseThrow(() -> new ResourceNotFoundException("Funcionário não encontrado."));
    }

    @Transactional
    Employee create(String cpf, EmployeeData data, String initialPassword) {
        validate(null, data);
        var userId = accounts.createEmployeeAccount(
                cpf, data.registration().strip(), data.fullName().strip(), initialPassword);
        return employees.save(new Employee(userId, cpf, data, clock.instant()));
    }

    @Transactional
    Employee update(UUID id, EmployeeData data, ActivityStatus status) {
        var employee = get(id);
        validate(id, data);
        accounts.updateProfile(
                employee.getUserId(),
                data.fullName().strip(),
                data.registration().strip());
        if (employee.getStatus() != status) {
            accounts.setActive(employee.getUserId(), status == ActivityStatus.ACTIVE);
        }
        employee.update(data, status, clock.instant());
        return employee;
    }

    @Transactional
    void resetPassword(UUID id, String newPassword) {
        accounts.resetPassword(get(id).getUserId(), newPassword);
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<EmployeeReference> find(UUID employeeId) {
        return employees.findById(employeeId).map(EmployeeService::reference);
    }

    @Override
    @Transactional(readOnly = true)
    public Map<UUID, EmployeeReference> findAll(Collection<UUID> employeeIds) {
        return employees.findAllById(employeeIds).stream()
                .map(EmployeeService::reference)
                .collect(Collectors.toMap(EmployeeReference::id, Function.identity()));
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<EmployeeReference> findByUserId(UUID userId) {
        return employees.findByUserId(userId).map(EmployeeService::reference);
    }

    private static EmployeeReference reference(Employee employee) {
        return new EmployeeReference(
                employee.getId(),
                employee.getUserId(),
                employee.getEstablishmentId(),
                employee.getFullName(),
                employee.getCpf(),
                employee.getPis(),
                employee.getRegistration(),
                employee.getStatus());
    }

    private void validate(UUID id, EmployeeData data) {
        if (establishments.findActive(data.establishmentId()).isEmpty()) {
            throw BusinessRuleException.unprocessable(
                    "unknown_establishment", "Estabelecimento não encontrado ou inativo.");
        }
        if (data.supervisorId() != null) {
            if (data.supervisorId().equals(id)) {
                throw BusinessRuleException.unprocessable(
                        "invalid_supervisor", "O funcionário não pode ser supervisor de si mesmo.");
            }
            if (!employees.existsById(data.supervisorId())) {
                throw BusinessRuleException.unprocessable("invalid_supervisor", "Supervisor não encontrado.");
            }
        }
        if (data.pis() != null && !data.pis().isBlank()) {
            var pis = Pis.normalize(data.pis());
            var duplicated = id == null ? employees.existsByPis(pis) : employees.existsByPisAndIdNot(pis, id);
            if (duplicated) {
                throw BusinessRuleException.conflict("duplicate_pis", "Já existe um funcionário com este PIS.");
            }
        }
    }
}
