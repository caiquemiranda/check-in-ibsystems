package br.com.ibsystems.checkin.location;

import br.com.ibsystems.checkin.location.WorkLocation.WorkLocationData;
import br.com.ibsystems.checkin.shared.domain.ActivityStatus;
import br.com.ibsystems.checkin.shared.validation.Cnpj;
import br.com.ibsystems.checkin.shared.web.BusinessRuleException;
import br.com.ibsystems.checkin.shared.web.ResourceNotFoundException;
import java.time.Clock;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
class LocationService implements Geofence {

    private final ClientRepository clients;
    private final WorkLocationRepository locations;
    private final Clock clock;

    LocationService(ClientRepository clients, WorkLocationRepository locations, Clock clock) {
        this.clients = clients;
        this.locations = locations;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    List<Client> listClients() {
        return clients.findAllByOrderByNameAsc();
    }

    @Transactional(readOnly = true)
    Client getClient(UUID id) {
        return clients.findById(id).orElseThrow(() -> new ResourceNotFoundException("Cliente não encontrado."));
    }

    @Transactional
    Client createClient(String name, String cnpj) {
        if (hasText(cnpj) && clients.existsByCnpj(Cnpj.normalize(cnpj))) {
            throw duplicateClientCnpj();
        }
        return clients.save(new Client(name, cnpj, clock.instant()));
    }

    @Transactional
    Client updateClient(UUID id, String name, String cnpj, ActivityStatus status) {
        var client = getClient(id);
        if (hasText(cnpj) && clients.existsByCnpjAndIdNot(Cnpj.normalize(cnpj), id)) {
            throw duplicateClientCnpj();
        }
        client.update(name, cnpj, status, clock.instant());
        return client;
    }

    @Transactional(readOnly = true)
    List<WorkLocation> listLocations(UUID clientId) {
        return clientId == null
                ? locations.findAllByOrderByNameAsc()
                : locations.findByClientIdOrderByNameAsc(clientId);
    }

    @Transactional(readOnly = true)
    WorkLocation getLocation(UUID id) {
        return locations
                .findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Local de trabalho não encontrado."));
    }

    @Transactional
    WorkLocation createLocation(UUID clientId, WorkLocationData data) {
        var client = clients.findById(clientId)
                .orElseThrow(() -> BusinessRuleException.unprocessable("unknown_client", "Cliente não encontrado."));
        if (client.getStatus() != ActivityStatus.ACTIVE) {
            throw BusinessRuleException.unprocessable("inactive_client", "O cliente está inativo.");
        }
        validatePeriod(data);
        return locations.save(new WorkLocation(clientId, data, clock.instant()));
    }

    @Transactional
    WorkLocation updateLocation(UUID id, WorkLocationData data, ActivityStatus status) {
        var location = getLocation(id);
        validatePeriod(data);
        location.update(data, status, clock.instant());
        return location;
    }

    @Override
    @Transactional(readOnly = true)
    public GeofenceResult evaluate(UUID workLocationId, double latitude, double longitude) {
        var location = getLocation(workLocationId);
        var distance = locations.distanceInMeters(workLocationId, latitude, longitude);
        return new GeofenceResult(
                workLocationId, distance, location.getRadiusMeters(), distance <= location.getRadiusMeters());
    }

    private static void validatePeriod(WorkLocationData data) {
        if (data.validUntil() != null && data.validUntil().isBefore(data.validFrom())) {
            throw BusinessRuleException.unprocessable(
                    "invalid_period", "O fim da vigência deve ser igual ou posterior ao início.");
        }
    }

    private static boolean hasText(String value) {
        return value != null && !value.isBlank();
    }

    private static BusinessRuleException duplicateClientCnpj() {
        return BusinessRuleException.conflict("duplicate_cnpj", "Já existe um cliente com este CNPJ.");
    }
}
