package br.com.ibsystems.checkin.shared.validation;

import java.util.Locale;
import java.util.regex.Pattern;

public final class Cnpj {

    private static final Pattern FORMAT = Pattern.compile("[0-9A-Z]{12}[0-9]{2}");
    private static final int[] FIRST_WEIGHTS = {5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2};
    private static final int[] SECOND_WEIGHTS = {6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2};

    private Cnpj() {}

    public static String normalize(String value) {
        return value == null ? "" : value.replaceAll("[.\\-/\\s]", "").toUpperCase(Locale.ROOT);
    }

    public static boolean isValid(String value) {
        var cnpj = normalize(value);
        if (!FORMAT.matcher(cnpj).matches() || cnpj.chars().distinct().count() == 1) {
            return false;
        }
        return checkDigit(cnpj, FIRST_WEIGHTS) == cnpj.charAt(12) - '0'
                && checkDigit(cnpj, SECOND_WEIGHTS) == cnpj.charAt(13) - '0';
    }

    private static int checkDigit(String cnpj, int[] weights) {
        int sum = 0;
        for (int i = 0; i < weights.length; i++) {
            sum += (cnpj.charAt(i) - '0') * weights[i];
        }
        int remainder = sum % 11;
        return remainder < 2 ? 0 : 11 - remainder;
    }
}
