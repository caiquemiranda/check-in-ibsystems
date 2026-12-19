package br.com.ibsystems.checkin.location;

import br.com.ibsystems.checkin.location.WorkLocation.WorkLocationData;
import br.com.ibsystems.checkin.shared.domain.ActivityStatus;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.net.URI;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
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
@RequestMapping("/api/v1/work-locations")
@Tag(name = "Locais de trabalho")
@PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR')")
class WorkLocationController {

    private static final String STATE_PATTERN =
            "AC|AL|AP|AM|BA|CE|DF|ES|GO|MA|MT|MS|MG|PA|PB|PR|PE|PI|RJ|RN|RS|RO|RR|SC|SP|SE|TO";

    private final LocationService service;

    WorkLocationController(LocationService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(summary = "Lista os locais de trabalho, opcionalmente de um cliente")
    List<WorkLocationResponse> list(@RequestParam(required = false) UUID clientId) {
        return service.listLocations(clientId).stream()
                .map(WorkLocationResponse::from)
                .toList();
    }

    @GetMapping("/{id}")
    @Operation(summary = "Detalha um local de trabalho")
    WorkLocationResponse get(@PathVariable UUID id) {
        return WorkLocationResponse.from(service.getLocation(id));
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Cadastra um local de trabalho")
    ResponseEntity<WorkLocationResponse> create(@Valid @RequestBody CreateWorkLocationRequest request) {
        var location = service.createLocation(request.clientId(), request.toData());
        return ResponseEntity.created(URI.create("/api/v1/work-locations/" + location.getId()))
                .body(WorkLocationResponse.from(location));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Atualiza um local de trabalho")
    WorkLocationResponse update(@PathVariable UUID id, @Valid @RequestBody UpdateWorkLocationRequest request) {
        return WorkLocationResponse.from(service.updateLocation(id, request.toData(), request.status()));
    }

    @GetMapping("/{id}/geofence")
    @Operation(summary = "Calcula a distância de um ponto ao local e indica se está dentro do raio")
    Geofence.GeofenceResult geofence(
            @PathVariable UUID id,
            @RequestParam @DecimalMin("-90") @DecimalMax("90") double latitude,
            @RequestParam @DecimalMin("-180") @DecimalMax("180") double longitude) {
        return service.evaluate(id, latitude, longitude);
    }

    record CreateWorkLocationRequest(
            @NotNull UUID clientId,
            @NotBlank @Size(max = 120) String name,
            @NotBlank @Size(max = 200) String addressLine,
            @NotBlank @Size(max = 100) String city,

            @NotBlank @Pattern(regexp = STATE_PATTERN, flags = Pattern.Flag.CASE_INSENSITIVE, message = "UF inválida.")
            String state,

            @NotNull @DecimalMin("-90") @DecimalMax("90") BigDecimal latitude,
            @NotNull @DecimalMin("-180") @DecimalMax("180") BigDecimal longitude,
            @NotNull @Min(10) @Max(5000) Integer radiusMeters,
            @NotNull LocalDate validFrom,
            LocalDate validUntil) {

        WorkLocationData toData() {
            return new WorkLocationData(
                    name, addressLine, city, state, latitude, longitude, radiusMeters, validFrom, validUntil);
        }
    }

    record UpdateWorkLocationRequest(
            @NotBlank @Size(max = 120) String name,
            @NotBlank @Size(max = 200) String addressLine,
            @NotBlank @Size(max = 100) String city,

            @NotBlank @Pattern(regexp = STATE_PATTERN, flags = Pattern.Flag.CASE_INSENSITIVE, message = "UF inválida.")
            String state,

            @NotNull @DecimalMin("-90") @DecimalMax("90") BigDecimal latitude,
            @NotNull @DecimalMin("-180") @DecimalMax("180") BigDecimal longitude,
            @NotNull @Min(10) @Max(5000) Integer radiusMeters,
            @NotNull LocalDate validFrom,
            LocalDate validUntil,
            @NotNull ActivityStatus status) {

        WorkLocationData toData() {
            return new WorkLocationData(
                    name, addressLine, city, state, latitude, longitude, radiusMeters, validFrom, validUntil);
        }
    }

    record WorkLocationResponse(
            UUID id,
            UUID clientId,
            String name,
            String addressLine,
            String city,
            String state,
            BigDecimal latitude,
            BigDecimal longitude,
            int radiusMeters,
            LocalDate validFrom,
            LocalDate validUntil,
            ActivityStatus status) {

        static WorkLocationResponse from(WorkLocation location) {
            return new WorkLocationResponse(
                    location.getId(),
                    location.getClientId(),
                    location.getName(),
                    location.getAddressLine(),
                    location.getCity(),
                    location.getState(),
                    location.getLatitude(),
                    location.getLongitude(),
                    location.getRadiusMeters(),
                    location.getValidFrom(),
                    location.getValidUntil(),
                    location.getStatus());
        }
    }
}
