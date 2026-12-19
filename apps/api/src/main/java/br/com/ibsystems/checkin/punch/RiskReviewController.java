package br.com.ibsystems.checkin.punch;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/punches/{punchId}/reviews")
@Tag(name = "Marcações")
class RiskReviewController {

    private final RiskReviewService service;

    RiskReviewController(RiskReviewService service) {
        this.service = service;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR')")
    @Operation(summary = "Registra a análise de uma marcação com risco; análises anteriores são preservadas")
    RiskReviewView review(
            @PathVariable UUID punchId, @AuthenticationPrincipal Jwt jwt, @Valid @RequestBody ReviewRequest request) {
        return service.review(
                punchId,
                UUID.fromString(jwt.getSubject()),
                jwt.getClaimAsString("name"),
                request.decision(),
                request.note());
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR')")
    @Operation(summary = "Histórico de análises de uma marcação, da mais recente para a mais antiga")
    List<RiskReviewView> history(@PathVariable UUID punchId) {
        return service.history(punchId);
    }

    record ReviewRequest(
            @NotNull ReviewDecision decision,
            @NotBlank @Size(min = 10, max = 1000) String note) {}
}
