package br.com.ibsystems.checkin.shared.validation;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;

class CpfTest {

    @ParameterizedTest
    @ValueSource(strings = {"52998224725", "529.982.247-25", "11144477735", "111.444.777-35"})
    void acceptsValidCpf(String value) {
        assertThat(Cpf.isValid(value)).isTrue();
    }

    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = {"52998224724", "11111111111", "1234567890", "123456789012", "abc"})
    void rejectsInvalidCpf(String value) {
        assertThat(Cpf.isValid(value)).isFalse();
    }

    @ParameterizedTest
    @ValueSource(strings = {"529.982.247-25", " 529 982 247 25 "})
    void normalizesToDigits(String value) {
        assertThat(Cpf.normalize(value)).isEqualTo("52998224725");
    }
}
