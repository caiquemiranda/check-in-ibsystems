package br.com.ibsystems.checkin.device;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

public interface DeviceRegistry {

    Optional<DeviceReference> find(UUID deviceId);

    record DeviceReference(UUID id, UUID employeeId, DeviceStatus status, String publicKey, Instant createdAt) {}
}
