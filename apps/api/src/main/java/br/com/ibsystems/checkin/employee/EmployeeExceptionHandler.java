package br.com.ibsystems.checkin.employee;

import br.com.ibsystems.checkin.auth.WeakPasswordException;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@Order(Ordered.HIGHEST_PRECEDENCE)
@RestControllerAdvice(assignableTypes = EmployeeController.class)
class EmployeeExceptionHandler {

    @ExceptionHandler(WeakPasswordException.class)
    ProblemDetail weakPassword(WeakPasswordException exception) {
        var problem = ProblemDetail.forStatusAndDetail(
                HttpStatus.UNPROCESSABLE_CONTENT, "A senha não atende à política de segurança.");
        problem.setTitle("Senha fraca");
        problem.setProperty("code", "weak_password");
        problem.setProperty("violations", exception.getViolations());
        return problem;
    }
}
