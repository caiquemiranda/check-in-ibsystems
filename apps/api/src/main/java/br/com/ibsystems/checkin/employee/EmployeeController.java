package br.com.ibsystems.checkin.employee;

import br.com.ibsystems.checkin.employee.Employee.EmployeeData;
import br.com.ibsystems.checkin.shared.domain.ActivityStatus;
import br.com.ibsystems.checkin.shared.validation.CpfNumber;
import br.com.ibsystems.checkin.shared.validation.PisNumber;
import br.com.ibsystems.checkin.shared.web.PageResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PastOrPresent;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.net.URI;
import java.time.LocalDate;
import java.util.UUID;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@Validated
@RequestMapping("/api/v1/employees")
@Tag(name = "Funcionários")
@PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR')")
class EmployeeController {

    private static final String REGISTRATION_PATTERN = "[A-Za-z0-9.\\-]+";

    private final EmployeeService service;

    EmployeeController(EmployeeService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(summary = "Pesquisa funcionários por nome, CPF ou matrícula")
    PageResponse<EmployeeResponse> search(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) UUID establishmentId,
            @RequestParam(required = false) ActivityStatus status,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {
        var pageable = PageRequest.of(page, size, Sort.by("fullName").and(Sort.by("id")));
        return PageResponse.from(service.search(search, establishmentId, status, pageable), EmployeeResponse::from);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Detalha um funcionário")
    EmployeeResponse get(@PathVariable UUID id) {
        return EmployeeResponse.from(service.get(id));
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Cadastra um funcionário e cria o acesso ao aplicativo")
    ResponseEntity<EmployeeResponse> create(@Valid @RequestBody CreateEmployeeRequest request) {
        var employee = service.create(request.cpf(), request.toData(), request.initialPassword());
        return ResponseEntity.created(URI.create("/api/v1/employees/" + employee.getId()))
                .body(EmployeeResponse.from(employee));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Atualiza um funcionário")
    EmployeeResponse update(@PathVariable UUID id, @Valid @RequestBody UpdateEmployeeRequest request) {
        return EmployeeResponse.from(service.update(id, request.toData(), request.status()));
    }

    @PutMapping("/{id}/password")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Redefine a senha do funcionário e encerra as sessões ativas")
    ResponseEntity<Void> resetPassword(@PathVariable UUID id, @Valid @RequestBody ResetPasswordRequest request) {
        service.resetPassword(id, request.password());
        return ResponseEntity.noContent().build();
    }

    record CreateEmployeeRequest(
            @NotBlank @Size(max = 160) String fullName,
            @NotBlank @CpfNumber String cpf,

            @NotBlank @Size(max = 32) @Pattern(regexp = REGISTRATION_PATTERN, message = "Matrícula inválida.")
            String registration,

            @PisNumber String pis,
            @NotBlank @Size(max = 100) String jobTitle,
            @Size(max = 100) String department,
            @NotNull @PastOrPresent LocalDate admissionDate,
            @NotNull UUID establishmentId,
            UUID supervisorId,
            @NotBlank @Size(max = 128) String initialPassword) {

        EmployeeData toData() {
            return new EmployeeData(
                    fullName, registration, pis, jobTitle, department, admissionDate, establishmentId, supervisorId);
        }
    }

    record UpdateEmployeeRequest(
            @NotBlank @Size(max = 160) String fullName,

            @NotBlank @Size(max = 32) @Pattern(regexp = REGISTRATION_PATTERN, message = "Matrícula inválida.")
            String registration,

            @PisNumber String pis,
            @NotBlank @Size(max = 100) String jobTitle,
            @Size(max = 100) String department,
            @NotNull @PastOrPresent LocalDate admissionDate,
            @NotNull UUID establishmentId,
            UUID supervisorId,
            @NotNull ActivityStatus status) {

        EmployeeData toData() {
            return new EmployeeData(
                    fullName, registration, pis, jobTitle, department, admissionDate, establishmentId, supervisorId);
        }
    }

    record ResetPasswordRequest(@NotBlank @Size(max = 128) String password) {}

    record EmployeeResponse(
            UUID id,
            String fullName,
            String cpf,
            String registration,
            String pis,
            String jobTitle,
            String department,
            LocalDate admissionDate,
            UUID establishmentId,
            UUID supervisorId,
            ActivityStatus status) {

        static EmployeeResponse from(Employee employee) {
            return new EmployeeResponse(
                    employee.getId(),
                    employee.getFullName(),
                    employee.getCpf(),
                    employee.getRegistration(),
                    employee.getPis(),
                    employee.getJobTitle(),
                    employee.getDepartment(),
                    employee.getAdmissionDate(),
                    employee.getEstablishmentId(),
                    employee.getSupervisorId(),
                    employee.getStatus());
        }
    }
}
