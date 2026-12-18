package br.com.ibsystems.checkin.auth;

import java.util.ArrayList;
import java.util.List;

final class PasswordPolicy {

    static final int MIN_LENGTH = 8;
    static final int MAX_LENGTH = 128;

    private PasswordPolicy() {}

    static List<String> violations(String password, User user) {
        var violations = new ArrayList<String>();
        if (password == null || password.length() < MIN_LENGTH) {
            violations.add("A senha deve ter pelo menos %d caracteres.".formatted(MIN_LENGTH));
            return violations;
        }
        if (password.length() > MAX_LENGTH) {
            violations.add("A senha deve ter no máximo %d caracteres.".formatted(MAX_LENGTH));
        }
        if (password.chars().noneMatch(Character::isLetter)) {
            violations.add("A senha deve conter ao menos uma letra.");
        }
        if (password.chars().noneMatch(Character::isDigit)) {
            violations.add("A senha deve conter ao menos um número.");
        }
        var digitsOnly = password.replaceAll("\\D", "");
        if (digitsOnly.contains(user.getCpf())
                || (user.getRegistration() != null && password.contains(user.getRegistration()))) {
            violations.add("A senha não pode conter o CPF ou a matrícula.");
        }
        return violations;
    }
}
