package br.com.ibsystems.checkin.company;

import br.com.ibsystems.checkin.company.Establishment.EstablishmentData;
import br.com.ibsystems.checkin.shared.domain.ActivityStatus;
import br.com.ibsystems.checkin.shared.validation.CnpjNumber;
import br.com.ibsystems.checkin.shared.validation.TimeZoneId;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/establishments")
@Tag(name = "Estabelecimentos")
@PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR')")
class EstablishmentController {

    private static final String STATE_PATTERN =
            "AC|AL|AP|AM|BA|CE|DF|ES|GO|MA|MT|MS|MG|PA|PB|PR|PE|PI|RJ|RN|RS|RO|RR|SC|SP|SE|TO";

    private final CompanyService service;

    EstablishmentController(CompanyService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(summary = "Lista os estabelecimentos, opcionalmente de uma empresa")
    List<EstablishmentResponse> list(@RequestParam(required = false) UUID companyId) {
        return service.listEstablishments(companyId).stream()
                .map(EstablishmentResponse::from)
                .toList();
    }

    @GetMapping("/{id}")
    @Operation(summary = "Detalha um estabelecimento")
    EstablishmentResponse get(@PathVariable UUID id) {
        return EstablishmentResponse.from(service.getEstablishment(id));
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Cadastra um estabelecimento")
    ResponseEntity<EstablishmentResponse> create(@Valid @RequestBody CreateEstablishmentRequest request) {
        var establishment = service.createEstablishment(request.companyId(), request.toData());
        return ResponseEntity.created(URI.create("/api/v1/establishments/" + establishment.getId()))
                .body(EstablishmentResponse.from(establishment));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Atualiza um estabelecimento")
    EstablishmentResponse update(@PathVariable UUID id, @Valid @RequestBody UpdateEstablishmentRequest request) {
        return EstablishmentResponse.from(service.updateEstablishment(id, request.toData(), request.status()));
    }

    record CreateEstablishmentRequest(
            @NotNull UUID companyId,
            @NotBlank @Size(max = 120) String name,
            @CnpjNumber String cnpj,
            @NotBlank @Size(max = 200) String addressLine,
            @NotBlank @Size(max = 100) String city,

            @NotBlank @Pattern(regexp = STATE_PATTERN, flags = Pattern.Flag.CASE_INSENSITIVE, message = "UF inválida.")
            String state,

            @Pattern(regexp = "\\d{5}-?\\d{3}", message = "CEP inválido.")
            String postalCode,

            @NotBlank @TimeZoneId String timeZone) {

        EstablishmentData toData() {
            return new EstablishmentData(name, cnpj, addressLine, city, state, postalCode, timeZone);
        }
    }

    record UpdateEstablishmentRequest(
            @NotBlank @Size(max = 120) String name,
            @CnpjNumber String cnpj,
            @NotBlank @Size(max = 200) String addressLine,
            @NotBlank @Size(max = 100) String city,

            @NotBlank @Pattern(regexp = STATE_PATTERN, flags = Pattern.Flag.CASE_INSENSITIVE, message = "UF inválida.")
            String state,

            @Pattern(regexp = "\\d{5}-?\\d{3}", message = "CEP inválido.")
            String postalCode,

            @NotBlank @TimeZoneId String timeZone,
            @NotNull ActivityStatus status) {

        EstablishmentData toData() {
            return new EstablishmentData(name, cnpj, addressLine, city, state, postalCode, timeZone);
        }
    }

    record EstablishmentResponse(
            UUID id,
            UUID companyId,
            String name,
            String cnpj,
            String addressLine,
            String city,
            String state,
            String postalCode,
            String timeZone,
            ActivityStatus status) {

        static EstablishmentResponse from(Establishment establishment) {
            return new EstablishmentResponse(
                    establishment.getId(),
                    establishment.getCompanyId(),
                    establishment.getName(),
                    establishment.getCnpj(),
                    establishment.getAddressLine(),
                    establishment.getCity(),
                    establishment.getState(),
                    establishment.getPostalCode(),
                    establishment.getTimeZone(),
                    establishment.getStatus());
        }
    }
}
