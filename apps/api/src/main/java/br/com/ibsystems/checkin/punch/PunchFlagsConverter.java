package br.com.ibsystems.checkin.punch;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;
import java.util.Arrays;
import java.util.EnumSet;
import java.util.Set;
import java.util.stream.Collectors;

@Converter
class PunchFlagsConverter implements AttributeConverter<Set<PunchFlag>, String> {

    @Override
    public String convertToDatabaseColumn(Set<PunchFlag> flags) {
        return flags.stream().sorted().map(Enum::name).collect(Collectors.joining(","));
    }

    @Override
    public Set<PunchFlag> convertToEntityAttribute(String value) {
        if (value == null || value.isBlank()) {
            return EnumSet.noneOf(PunchFlag.class);
        }
        return Arrays.stream(value.split(","))
                .map(PunchFlag::valueOf)
                .collect(Collectors.toCollection(() -> EnumSet.noneOf(PunchFlag.class)));
    }
}
