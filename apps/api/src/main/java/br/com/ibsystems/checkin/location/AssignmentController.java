package br.com.ibsystems.checkin.location;

import br.com.ibsystems.checkin.location.AssignmentService.AssignmentView;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import java.net.URI;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/assignments")
@Tag(name = "Vínculos com locais de trabalho")
@PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR')")
class AssignmentController {

    private final AssignmentService service;

    AssignmentController(AssignmentService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(summary = "Lista os vínculos de um funcionário ou de um local de trabalho")
    List<AssignmentView> list(
            @RequestParam(required = false) UUID employeeId, @RequestParam(required = false) UUID workLocationId) {
        return service.list(employeeId, workLocationId);
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Vincula um funcionário a um local de trabalho")
    ResponseEntity<AssignmentView> assign(@Valid @RequestBody AssignRequest request) {
        var assignment = service.assign(
                request.employeeId(), request.workLocationId(), request.validFrom(), request.validUntil());
        return ResponseEntity.created(URI.create("/api/v1/assignments/" + assignment.id()))
                .body(assignment);
    }

    @PostMapping("/{id}/end")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Encerra a vigência de um vínculo")
    AssignmentView end(@PathVariable UUID id, @Valid @RequestBody EndRequest request) {
        return service.end(id, request.validUntil());
    }

    record AssignRequest(
            @NotNull UUID employeeId,
            @NotNull UUID workLocationId,
            @NotNull LocalDate validFrom,
            LocalDate validUntil) {}

    record EndRequest(@NotNull LocalDate validUntil) {}
}
