package br.com.ibsystems.checkin.punch;

import static org.assertj.core.api.Assertions.assertThat;

import br.com.ibsystems.checkin.support.IntegrationTest;
import java.util.Arrays;
import java.util.stream.Collectors;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;

@IntegrationTest
class PunchRiskTest {

    @Autowired
    JdbcTemplate jdbc;

    @ParameterizedTest
    @CsvSource(
            delimiter = ';',
            value = {
                "'';0",
                "LOW_ACCURACY;10",
                "NO_LOCATION;10",
                "OFFLINE;5",
                "OUTSIDE_GEOFENCE;20",
                "NO_ASSIGNMENT;20",
                "NEW_DEVICE;15",
                "UNVERIFIED_DEVICE;15",
                "CLOCK_DIVERGENCE;35",
                "CLOCK_UNTRUSTED;35",
                "MOCK_LOCATION;50",
                "INVALID_SIGNATURE;40",
                "IMPROBABLE_TRAVEL;35"
            })
    void appliesTheSpecificationWeights(String flags, int expected) {
        assertThat(score(flags)).isEqualTo(expected);
    }

    @Test
    void countsEachGroupOnceAndCapsAtOneHundred() {
        assertThat(score("NEW_DEVICE,UNVERIFIED_DEVICE")).isEqualTo(15);
        assertThat(score("CLOCK_DIVERGENCE,CLOCK_UNTRUSTED")).isEqualTo(35);
        assertThat(score("OFFLINE,OUTSIDE_GEOFENCE")).isEqualTo(25);
        assertThat(score(Arrays.stream(PunchFlag.values()).map(Enum::name).collect(Collectors.joining(","))))
                .isEqualTo(100);
    }

    @Test
    void scoresEveryKnownFlag() {
        for (var flag : PunchFlag.values()) {
            assertThat(score(flag.name())).as(flag.name()).isPositive();
        }
    }

    @ParameterizedTest
    @CsvSource({"0,NORMAL", "19,NORMAL", "20,ATTENTION", "39,ATTENTION", "40,REVIEW", "69,REVIEW", "70,PRIORITY"})
    void classifiesTheScore(int score, RiskLevel level) {
        assertThat(RiskLevel.of(score)).isEqualTo(level);
    }

    private int score(String flags) {
        return jdbc.queryForObject("select checkin.punch_risk_score(?)", Integer.class, flags);
    }
}
