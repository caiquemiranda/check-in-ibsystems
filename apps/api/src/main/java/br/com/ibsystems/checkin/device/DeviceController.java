package br.com.ibsystems.checkin.device;

import br.com.ibsystems.checkin.device.DeviceService.DeviceData;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.net.URI;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/devices")
@Tag(name = "Aparelhos")
class DeviceController {

    private final DeviceService service;

    DeviceController(DeviceService service) {
        this.service = service;
    }

    @PostMapping
    @PreAuthorize("hasRole('EMPLOYEE')")
    @Operation(summary = "Vincula o aparelho ao funcionário autenticado ou confirma um vínculo existente")
    ResponseEntity<DeviceResponse> register(
            @AuthenticationPrincipal Jwt jwt, @Valid @RequestBody RegisterDeviceRequest request) {
        var registration = service.register(UUID.fromString(jwt.getSubject()), request.toData());
        var body = DeviceResponse.from(registration.device());
        return registration.created()
                ? ResponseEntity.created(URI.create("/api/v1/devices/" + body.id()))
                        .body(body)
                : ResponseEntity.ok(body);
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR')")
    @Operation(summary = "Lista os aparelhos de um funcionário")
    List<DeviceResponse> list(@RequestParam UUID employeeId) {
        return service.list(employeeId).stream().map(DeviceResponse::from).toList();
    }

    @PostMapping("/{id}/approve")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Aprova um aparelho e revoga o anterior do funcionário")
    DeviceResponse approve(@PathVariable UUID id) {
        return DeviceResponse.from(service.approve(id));
    }

    @PostMapping("/{id}/revoke")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Revoga um aparelho e encerra as sessões do funcionário")
    DeviceResponse revoke(@PathVariable UUID id) {
        return DeviceResponse.from(service.revoke(id));
    }

    record RegisterDeviceRequest(
            @NotBlank @Size(max = 64) @Pattern(regexp = "[A-Za-z0-9-]+")
            String installationId,

            @NotBlank @Size(max = 64) String publicKey,
            @NotNull DevicePlatform platform,
            @Size(max = 100) String model,
            @Size(max = 32) String appVersion) {

        DeviceData toData() {
            return new DeviceData(installationId, publicKey, platform, model, appVersion);
        }
    }

    record DeviceResponse(
            UUID id,
            UUID employeeId,
            DevicePlatform platform,
            String model,
            String appVersion,
            DeviceStatus status,
            Instant createdAt,
            Instant lastSeenAt,
            Instant approvedAt,
            Instant revokedAt) {

        static DeviceResponse from(Device device) {
            return new DeviceResponse(
                    device.getId(),
                    device.getEmployeeId(),
                    device.getPlatform(),
                    device.getModel(),
                    device.getAppVersion(),
                    device.getStatus(),
                    device.getCreatedAt(),
                    device.getLastSeenAt(),
                    device.getApprovedAt(),
                    device.getRevokedAt());
        }
    }
}
