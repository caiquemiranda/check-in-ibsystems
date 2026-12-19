package br.com.ibsystems.checkin.punch;

import br.com.ibsystems.checkin.punch.PunchService.PunchCommand;
import br.com.ibsystems.checkin.punch.PunchService.PunchFilter;
import br.com.ibsystems.checkin.shared.web.PageResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import java.net.URI;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@Validated
@RequestMapping("/api/v1/punches")
@Tag(name = "Marcações")
class PunchController {

    private static final ZoneId DEFAULT_ZONE = ZoneId.of("America/Sao_Paulo");

    private final PunchService service;

    PunchController(PunchService service) {
        this.service = service;
    }

    @PostMapping
    @PreAuthorize("hasRole('EMPLOYEE')")
    @Operation(summary = "Registra uma marcação do funcionário autenticado; repetir o eventId devolve a mesma marcação")
    ResponseEntity<PunchView> record(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody PunchRequest request) {
        var recorded = service.record(UUID.fromString(jwt.getSubject()), request.toCommand());
        var body = service.view(recorded.punch());
        return recorded.created()
                ? ResponseEntity.created(URI.create("/api/v1/punches/" + body.id()))
                        .body(body)
                : ResponseEntity.ok(body);
    }

    @GetMapping("/mine")
    @PreAuthorize("hasRole('EMPLOYEE')")
    @Operation(summary = "Marcações do funcionário autenticado no período (padrão: últimos 30 dias)")
    List<PunchView> mine(
            @AuthenticationPrincipal Jwt jwt,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        var until = to == null ? LocalDate.now(DEFAULT_ZONE) : to;
        return service.mine(UUID.fromString(jwt.getSubject()), from == null ? until.minusDays(29) : from, until);
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR')")
    @Operation(
            summary =
                    "Pesquisa marcações por período, funcionário, estabelecimento, local, alertas, risco mínimo e situação da análise")
    PageResponse<PunchView> search(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(required = false) UUID employeeId,
            @RequestParam(required = false) UUID establishmentId,
            @RequestParam(required = false) UUID workLocationId,
            @RequestParam(defaultValue = "false") boolean flaggedOnly,
            @RequestParam(defaultValue = "0") @Min(0) @Max(100) int minRisk,
            @RequestParam(defaultValue = "ANY") ReviewStatus review,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "50") @Min(1) @Max(200) int size) {
        var filter =
                new PunchFilter(from, to, employeeId, establishmentId, workLocationId, flaggedOnly, minRisk, review);
        var pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "punchedAt", "nsr"));
        var result = service.search(filter, pageable);
        return PageResponse.from(result, view -> view);
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR')")
    @Operation(summary = "Detalhe de uma marcação, com hash e evidências")
    PunchView get(@PathVariable UUID id) {
        return service.get(id);
    }

    record PunchRequest(
            @NotNull UUID eventId,
            @NotNull UUID deviceId,
            @NotNull Instant capturedAt,
            @DecimalMin("-90") @DecimalMax("90") Double latitude,
            @DecimalMin("-180") @DecimalMax("180") Double longitude,
            @PositiveOrZero Double accuracyMeters,
            @NotNull LocationStatus locationStatus,
            Boolean mockLocation,
            Boolean offline,
            Instant trustedTime,
            @Size(max = 128) String signature) {

        PunchCommand toCommand() {
            return new PunchCommand(
                    eventId,
                    deviceId,
                    capturedAt,
                    latitude,
                    longitude,
                    accuracyMeters,
                    locationStatus,
                    Boolean.TRUE.equals(mockLocation),
                    Boolean.TRUE.equals(offline),
                    trustedTime,
                    signature);
        }
    }
}
