package br.com.ibsystems.checkin.support;

import java.util.concurrent.ThreadLocalRandom;

public final class TestPis {

    private static final int[] WEIGHTS = {3, 2, 9, 8, 7, 6, 5, 4, 3, 2};

    private TestPis() {}

    public static String random() {
        var pis = new StringBuilder("1");
        int sum = WEIGHTS[0];
        for (int i = 1; i < WEIGHTS.length; i++) {
            int digit = ThreadLocalRandom.current().nextInt(10);
            pis.append(digit);
            sum += digit * WEIGHTS[i];
        }
        int checkDigit = 11 - sum % 11;
        return pis.append(checkDigit >= 10 ? 0 : checkDigit).toString();
    }
}
