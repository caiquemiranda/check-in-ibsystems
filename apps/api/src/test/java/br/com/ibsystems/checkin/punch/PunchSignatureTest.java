package br.com.ibsystems.checkin.punch;

import static org.assertj.core.api.Assertions.assertThat;

import br.com.ibsystems.checkin.punch.PunchService.PunchCommand;
import java.time.Instant;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class PunchSignatureTest {

    static final UUID EVENT = UUID.fromString("0d6c3f9e-1111-4222-8333-444455556666");
    static final UUID DEVICE = UUID.fromString("9b2f4c1a-7e3d-4b8a-9c6f-1a2b3c4d5e6f");

    @Test
    void buildsTheCanonicalMessageSharedWithTheApp() {
        var command = new PunchCommand(
                EVENT,
                DEVICE,
                Instant.parse("2026-12-17T10:58:30.123Z"),
                -12.93781234,
                -38.4321,
                14.25,
                LocationStatus.GRANTED,
                false,
                true,
                Instant.parse("2026-12-17T10:58:31.500Z"),
                null);

        assertThat(PunchSignature.canonical(command))
                .isEqualTo("v1|0d6c3f9e-1111-4222-8333-444455556666|9b2f4c1a-7e3d-4b8a-9c6f-1a2b3c4d5e6f"
                        + "|1797505110123|1797505111500|1|GRANTED|-12.937812|-38.432100|14.3|0");
    }

    @Test
    void leavesAbsentValuesEmpty() {
        var command = new PunchCommand(
                EVENT,
                DEVICE,
                Instant.parse("2026-12-17T10:58:30Z"),
                null,
                null,
                null,
                LocationStatus.DENIED,
                true,
                false,
                null,
                null);

        assertThat(PunchSignature.canonical(command))
                .isEqualTo("v1|0d6c3f9e-1111-4222-8333-444455556666|9b2f4c1a-7e3d-4b8a-9c6f-1a2b3c4d5e6f"
                        + "|1797505110000||0|DENIED||||1");
    }
}
