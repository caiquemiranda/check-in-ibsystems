package br.com.ibsystems.checkin.shared.validation;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

class PisTest {

    @ParameterizedTest
    @ValueSource(strings = {"120.45678.90-5", "12045678905", "23456789013"})
    void acceptsValidPis(String value) {
        assertThat(Pis.isValid(value)).isTrue();
    }

    @ParameterizedTest
    @ValueSource(strings = {"12045678904", "11111111111", "1204567890", ""})
    void rejectsInvalidPis(String value) {
        assertThat(Pis.isValid(value)).isFalse();
    }
}
