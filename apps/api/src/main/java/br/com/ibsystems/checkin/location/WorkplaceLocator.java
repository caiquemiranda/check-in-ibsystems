package br.com.ibsystems.checkin.location;

import java.time.LocalDate;
import java.util.Collection;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

public interface WorkplaceLocator {

    Optional<Workplace> locate(UUID employeeId, LocalDate date, Coordinates coordinates);

    Map<UUID, Workplace> describe(Collection<UUID> workLocationIds);

    record Coordinates(double latitude, double longitude) {}

    record Workplace(
            UUID workLocationId,
            String name,
            String clientName,
            int radiusMeters,
            Double distanceMeters,
            Boolean inside) {}
}
