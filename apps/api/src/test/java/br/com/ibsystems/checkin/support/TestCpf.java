package br.com.ibsystems.checkin.support;

import java.util.concurrent.ThreadLocalRandom;

public final class TestCpf {

    private TestCpf() {}

    public static String random() {
        var digits = new int[11];
        do {
            for (int i = 0; i < 9; i++) {
                digits[i] = ThreadLocalRandom.current().nextInt(10);
            }
        } while (allEqual(digits));
        digits[9] = checkDigit(digits, 9);
        digits[10] = checkDigit(digits, 10);
        var cpf = new StringBuilder();
        for (int digit : digits) {
            cpf.append(digit);
        }
        return cpf.toString();
    }

    private static boolean allEqual(int[] digits) {
        for (int i = 1; i < 9; i++) {
            if (digits[i] != digits[0]) {
                return false;
            }
        }
        return true;
    }

    private static int checkDigit(int[] digits, int position) {
        int sum = 0;
        for (int i = 0; i < position; i++) {
            sum += digits[i] * (position + 1 - i);
        }
        int remainder = (sum * 10) % 11;
        return remainder == 10 ? 0 : remainder;
    }
}
