package br.com.ibsystems.checkin.company;

import br.com.ibsystems.checkin.shared.domain.ActivityStatus;
import br.com.ibsystems.checkin.shared.validation.CnpjNumber;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.net.URI;
import java.util.List;
import java.util.UUID;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/companies")
@Tag(name = "Empresas")
@PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR')")
class CompanyController {

    private final CompanyService service;

    CompanyController(CompanyService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(summary = "Lista as empresas")
    List<CompanyResponse> list() {
        return service.listCompanies().stream().map(CompanyResponse::from).toList();
    }

    @GetMapping("/{id}")
    @Operation(summary = "Detalha uma empresa")
    CompanyResponse get(@PathVariable UUID id) {
        return CompanyResponse.from(service.getCompany(id));
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Cadastra uma empresa")
    ResponseEntity<CompanyResponse> create(@Valid @RequestBody CreateCompanyRequest request) {
        var company = service.createCompany(request.legalName(), request.tradeName(), request.cnpj());
        return ResponseEntity.created(URI.create("/api/v1/companies/" + company.getId()))
                .body(CompanyResponse.from(company));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Atualiza uma empresa")
    CompanyResponse update(@PathVariable UUID id, @Valid @RequestBody UpdateCompanyRequest request) {
        return CompanyResponse.from(
                service.updateCompany(id, request.legalName(), request.tradeName(), request.status()));
    }

    record CreateCompanyRequest(
            @NotBlank @Size(max = 160) String legalName,
            @Size(max = 160) String tradeName,
            @NotBlank @CnpjNumber String cnpj) {}

    record UpdateCompanyRequest(
            @NotBlank @Size(max = 160) String legalName,
            @Size(max = 160) String tradeName,
            @NotNull ActivityStatus status) {}

    record CompanyResponse(UUID id, String legalName, String tradeName, String cnpj, ActivityStatus status) {

        static CompanyResponse from(Company company) {
            return new CompanyResponse(
                    company.getId(),
                    company.getLegalName(),
                    company.getTradeName(),
                    company.getCnpj(),
                    company.getStatus());
        }
    }
}
