package br.com.ibsystems.checkin.shared.validation;

public final class Pis {

    private static final int[] WEIGHTS = {3, 2, 9, 8, 7, 6, 5, 4, 3, 2};

    private Pis() {}

    public static String normalize(String value) {
        return value == null ? "" : value.replaceAll("\\D", "");
    }

    public static boolean isValid(String value) {
        var digits = normalize(value);
        if (digits.length() != 11 || digits.chars().distinct().count() == 1) {
            return false;
        }
        int sum = 0;
        for (int i = 0; i < WEIGHTS.length; i++) {
            sum += (digits.charAt(i) - '0') * WEIGHTS[i];
        }
        int checkDigit = 11 - sum % 11;
        if (checkDigit >= 10) {
            checkDigit = 0;
        }
        return checkDigit == digits.charAt(10) - '0';
    }
}
