package br.com.ibsystems.checkin.company;

import java.util.Optional;
import java.util.UUID;

public interface EstablishmentDirectory {

    Optional<EstablishmentReference> findActive(UUID establishmentId);

    record EstablishmentReference(UUID id, UUID companyId, String name, String timeZone) {}
}
