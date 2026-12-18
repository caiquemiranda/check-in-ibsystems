package br.com.ibsystems.checkin.auth;

import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice(assignableTypes = {AuthController.class, CurrentUserController.class})
class AuthExceptionHandler {

    @ExceptionHandler(InvalidCredentialsException.class)
    ProblemDetail invalidCredentials() {
        var problem = ProblemDetail.forStatusAndDetail(HttpStatus.UNAUTHORIZED, "Credenciais inválidas.");
        problem.setTitle("Falha na autenticação");
        problem.setProperty("code", "invalid_credentials");
        return problem;
    }

    @ExceptionHandler(InvalidCurrentPasswordException.class)
    ProblemDetail invalidCurrentPassword() {
        var problem = ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, "A senha atual não confere.");
        problem.setTitle("Senha atual inválida");
        problem.setProperty("code", "invalid_current_password");
        return problem;
    }

    @ExceptionHandler(WeakPasswordException.class)
    ProblemDetail weakPassword(WeakPasswordException exception) {
        var problem = ProblemDetail.forStatusAndDetail(
                HttpStatus.UNPROCESSABLE_CONTENT, "A nova senha não atende à política de segurança.");
        problem.setTitle("Senha fraca");
        problem.setProperty("code", "weak_password");
        problem.setProperty("violations", exception.getViolations());
        return problem;
    }

    @ExceptionHandler(InvalidRefreshTokenException.class)
    ProblemDetail invalidRefreshToken() {
        var problem = ProblemDetail.forStatusAndDetail(HttpStatus.UNAUTHORIZED, "Sessão expirada. Entre novamente.");
        problem.setTitle("Sessão inválida");
        problem.setProperty("code", "invalid_refresh_token");
        return problem;
    }
}
