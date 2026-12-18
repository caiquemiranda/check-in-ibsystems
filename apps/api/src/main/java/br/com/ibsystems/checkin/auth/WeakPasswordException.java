package br.com.ibsystems.checkin.auth;

import java.util.List;

public class WeakPasswordException extends RuntimeException {

    private final List<String> violations;

    WeakPasswordException(List<String> violations) {
        super("Password does not satisfy the policy");
        this.violations = List.copyOf(violations);
    }

    public List<String> getViolations() {
        return violations;
    }
}
