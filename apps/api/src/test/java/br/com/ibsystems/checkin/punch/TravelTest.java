package br.com.ibsystems.checkin.punch;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;

import java.math.BigDecimal;
import java.time.Instant;
import org.junit.jupiter.api.Test;

class TravelTest {

    static final BigDecimal SALVADOR_LAT = new BigDecimal("-12.937800");
    static final BigDecimal SALVADOR_LNG = new BigDecimal("-38.432100");
    static final BigDecimal FEIRA_LAT = new BigDecimal("-12.266400");
    static final BigDecimal FEIRA_LNG = new BigDecimal("-38.966300");
    static final Instant NOON = Instant.parse("2026-12-17T15:00:00Z");

    @Test
    void measuresTheGreatCircleDistance() {
        assertThat(Travel.distanceMeters(-12.9378, -38.4321, -12.2664, -38.9663))
                .isCloseTo(94_000, within(3_000.0));
    }

    @Test
    void flagsJourneysFasterThanTheLimit() {
        assertThat(Travel.improbable(SALVADOR_LAT, SALVADOR_LNG, NOON, FEIRA_LAT, FEIRA_LNG, NOON.plusSeconds(600)))
                .isTrue();
        assertThat(Travel.improbable(SALVADOR_LAT, SALVADOR_LNG, NOON, FEIRA_LAT, FEIRA_LNG, NOON))
                .isTrue();
    }

    @Test
    void acceptsPlausibleJourneysAndShortDistances() {
        assertThat(Travel.improbable(SALVADOR_LAT, SALVADOR_LNG, NOON, FEIRA_LAT, FEIRA_LNG, NOON.plusSeconds(5400)))
                .isFalse();
        assertThat(Travel.improbable(
                        SALVADOR_LAT,
                        SALVADOR_LNG,
                        NOON,
                        new BigDecimal("-12.950000"),
                        new BigDecimal("-38.440000"),
                        NOON))
                .isFalse();
    }
}
