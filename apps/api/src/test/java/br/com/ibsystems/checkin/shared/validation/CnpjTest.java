package br.com.ibsystems.checkin.shared.validation;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

class CnpjTest {

    @ParameterizedTest
    @ValueSource(strings = {"11.222.333/0001-81", "11222333000181", "12.ABC.345/01DE-35", "12abc34501de35"})
    void acceptsNumericAndAlphanumericCnpj(String value) {
        assertThat(Cnpj.isValid(value)).isTrue();
    }

    @ParameterizedTest
    @ValueSource(strings = {"11222333000182", "00000000000000", "1122233300018", "12ABC34501DE3A", ""})
    void rejectsInvalidCnpj(String value) {
        assertThat(Cnpj.isValid(value)).isFalse();
    }

    @ParameterizedTest
    @ValueSource(strings = {"12.abc.345/01de-35"})
    void normalizesToUppercaseWithoutPunctuation(String value) {
        assertThat(Cnpj.normalize(value)).isEqualTo("12ABC34501DE35");
    }
}
