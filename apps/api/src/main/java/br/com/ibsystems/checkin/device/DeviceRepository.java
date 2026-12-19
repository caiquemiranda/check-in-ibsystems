package br.com.ibsystems.checkin.device;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

interface DeviceRepository extends JpaRepository<Device, UUID> {

    Optional<Device> findByEmployeeIdAndInstallationId(UUID employeeId, String installationId);

    List<Device> findByEmployeeIdOrderByCreatedAtDesc(UUID employeeId);

    List<Device> findByEmployeeIdAndStatus(UUID employeeId, DeviceStatus status);

    boolean existsByEmployeeIdAndCreatedAtBefore(UUID employeeId, Instant createdAt);
}
