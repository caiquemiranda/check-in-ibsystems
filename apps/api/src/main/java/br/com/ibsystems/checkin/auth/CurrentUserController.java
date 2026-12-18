package br.com.ibsystems.checkin.auth;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.UUID;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/auth")
@Tag(name = "Autenticação")
class CurrentUserController {

    private final UserRepository users;
    private final AuthenticationService authentication;

    CurrentUserController(UserRepository users, AuthenticationService authentication) {
        this.users = users;
        this.authentication = authentication;
    }

    @GetMapping("/me")
    @Operation(summary = "Dados do usuário autenticado")
    CurrentUserResponse me(@AuthenticationPrincipal Jwt jwt) {
        var user = users.findById(UUID.fromString(jwt.getSubject())).orElseThrow(InvalidCredentialsException::new);
        return new CurrentUserResponse(
                user.getId(),
                user.getFullName(),
                user.getCpf(),
                user.getRegistration(),
                user.getRoles().stream().map(Role::name).sorted().toList());
    }

    @PostMapping("/password")
    @Operation(summary = "Altera a senha e encerra as demais sessões")
    AuthController.TokenResponse changePassword(
            @AuthenticationPrincipal Jwt jwt, @Valid @RequestBody ChangePasswordRequest request) {
        return AuthController.TokenResponse.from(authentication.changePassword(
                UUID.fromString(jwt.getSubject()), request.currentPassword(), request.newPassword()));
    }

    record ChangePasswordRequest(
            @NotBlank @Size(max = 128) String currentPassword,
            @NotBlank @Size(max = 256) String newPassword) {}

    record CurrentUserResponse(UUID id, String name, String cpf, String registration, List<String> roles) {}
}
