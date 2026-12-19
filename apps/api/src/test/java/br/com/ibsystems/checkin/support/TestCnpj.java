package br.com.ibsystems.checkin.support;

import java.util.concurrent.ThreadLocalRandom;

public final class TestCnpj {

    private static final int[] FIRST_WEIGHTS = {5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2};
    private static final int[] SECOND_WEIGHTS = {6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2};

    private TestCnpj() {}

    public static String random() {
        var digits = new int[14];
        for (int i = 0; i < 8; i++) {
            digits[i] = ThreadLocalRandom.current().nextInt(10);
        }
        digits[11] = 1;
        digits[12] = checkDigit(digits, FIRST_WEIGHTS);
        digits[13] = checkDigit(digits, SECOND_WEIGHTS);
        var cnpj = new StringBuilder();
        for (int digit : digits) {
            cnpj.append(digit);
        }
        return cnpj.toString();
    }

    private static int checkDigit(int[] digits, int[] weights) {
        int sum = 0;
        for (int i = 0; i < weights.length; i++) {
            sum += digits[i] * weights[i];
        }
        int remainder = sum % 11;
        return remainder < 2 ? 0 : 11 - remainder;
    }
}
