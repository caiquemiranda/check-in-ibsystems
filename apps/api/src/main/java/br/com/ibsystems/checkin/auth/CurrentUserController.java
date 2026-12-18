package br.com.ibsystems.checkin.auth;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import java.util.UUID;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/auth")
@Tag(name = "Autenticação")
class CurrentUserController {

    private final UserRepository users;

    CurrentUserController(UserRepository users) {
        this.users = users;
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

    record CurrentUserResponse(UUID id, String name, String cpf, String registration, List<String> roles) {}
}
