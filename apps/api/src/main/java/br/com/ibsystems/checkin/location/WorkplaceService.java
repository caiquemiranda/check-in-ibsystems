package br.com.ibsystems.checkin.location;

import java.time.LocalDate;
import java.util.Collection;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
class WorkplaceService implements WorkplaceLocator {

    private final AssignmentRepository assignments;
    private final WorkLocationRepository locations;
    private final ClientRepository clients;

    WorkplaceService(AssignmentRepository assignments, WorkLocationRepository locations, ClientRepository clients) {
        this.assignments = assignments;
        this.locations = locations;
        this.clients = clients;
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<Workplace> locate(UUID employeeId, LocalDate date, Coordinates coordinates) {
        var hasPoint = coordinates != null;
        return assignments
                .findNearestActiveWorkplace(
                        employeeId,
                        date,
                        hasPoint,
                        hasPoint ? coordinates.latitude() : 0,
                        hasPoint ? coordinates.longitude() : 0)
                .flatMap(nearest -> locations
                        .findById(nearest.getWorkLocationId())
                        .map(location -> workplace(location, nearest.getDistanceMeters())));
    }

    @Override
    @Transactional(readOnly = true)
    public Map<UUID, Workplace> describe(Collection<UUID> workLocationIds) {
        return locations.findAllById(workLocationIds).stream()
                .map(location -> workplace(location, null))
                .collect(Collectors.toMap(Workplace::workLocationId, Function.identity()));
    }

    private Workplace workplace(WorkLocation location, Double distance) {
        var clientName =
                clients.findById(location.getClientId()).map(Client::getName).orElse(null);
        return new Workplace(
                location.getId(),
                location.getName(),
                clientName,
                location.getRadiusMeters(),
                distance,
                distance == null ? null : distance <= location.getRadiusMeters());
    }
}
