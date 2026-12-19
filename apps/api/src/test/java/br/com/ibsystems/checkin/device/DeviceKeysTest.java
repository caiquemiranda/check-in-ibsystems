package br.com.ibsystems.checkin.device;

import static org.assertj.core.api.Assertions.assertThat;

import java.nio.charset.StandardCharsets;
import org.junit.jupiter.api.Test;

class DeviceKeysTest {

    static final String APP_PUBLIC_KEY = "A6EHv/POEL4dcN0Y50vAmWfk1jCbpQ1fHdyGZBJVMbg=";
    static final String APP_SIGNATURE =
            "OaWPHau9H7XoWfr3wMLFIGiLbp3oESRocvF2/4pfvLHD2f6E+8wX17B/Yk2QG5Hix6QwyuKFX5xpAsrxkwSRCQ==";
    static final byte[] CANONICAL_MESSAGE =
            ("v1|0d6c3f9e-1111-4222-8333-444455556666|9b2f4c1a-7e3d-4b8a-9c6f-1a2b3c4d5e6f"
                            + "|1797505110123|1797505111500|1|GRANTED|-12.937812|-38.432100|14.3|0")
                    .getBytes(StandardCharsets.UTF_8);

    @Test
    void acceptsTheSignatureProducedByTheApp() {
        assertThat(DeviceKeys.verify(APP_PUBLIC_KEY, CANONICAL_MESSAGE, APP_SIGNATURE))
                .isTrue();
    }

    @Test
    void rejectsTamperedMessagesAndMalformedInput() {
        var tampered = new String(CANONICAL_MESSAGE, StandardCharsets.UTF_8)
                .replace("-12.937812", "-12.937813")
                .getBytes(StandardCharsets.UTF_8);

        assertThat(DeviceKeys.verify(APP_PUBLIC_KEY, tampered, APP_SIGNATURE)).isFalse();
        assertThat(DeviceKeys.verify(APP_PUBLIC_KEY, CANONICAL_MESSAGE, "não é base64"))
                .isFalse();
        assertThat(DeviceKeys.verify(APP_PUBLIC_KEY, CANONICAL_MESSAGE, null)).isFalse();
        assertThat(DeviceKeys.verify("chave inválida", CANONICAL_MESSAGE, APP_SIGNATURE))
                .isFalse();
    }
}
