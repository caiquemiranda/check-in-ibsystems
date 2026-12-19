package br.com.ibsystems.checkin.device;

import br.com.ibsystems.checkin.auth.UserAccounts;
import br.com.ibsystems.checkin.device.DeviceKeys.InvalidDeviceKeyException;
import br.com.ibsystems.checkin.employee.EmployeeDirectory;
import br.com.ibsystems.checkin.shared.domain.ActivityStatus;
import br.com.ibsystems.checkin.shared.web.BusinessRuleException;
import br.com.ibsystems.checkin.shared.web.ResourceNotFoundException;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
class DeviceService implements DeviceRegistry {

    static final Duration REPLACEMENT_WINDOW = Duration.ofDays(7);

    private final DeviceRepository devices;
    private final EmployeeDirectory employees;
    private final UserAccounts accounts;
    private final Clock clock;

    DeviceService(DeviceRepository devices, EmployeeDirectory employees, UserAccounts accounts, Clock clock) {
        this.devices = devices;
        this.employees = employees;
        this.accounts = accounts;
        this.clock = clock;
    }

    @Transactional
    Registration register(UUID userId, DeviceData data) {
        var employee = employees
                .findByUserId(userId)
                .filter(candidate -> candidate.status() == ActivityStatus.ACTIVE)
                .orElseThrow(() -> BusinessRuleException.unprocessable(
                        "not_an_employee", "O usuário não está vinculado a um funcionário ativo."));
        try {
            DeviceKeys.parse(data.publicKey());
        } catch (InvalidDeviceKeyException e) {
            throw BusinessRuleException.unprocessable("invalid_public_key", "A chave pública do aparelho é inválida.");
        }
        var now = clock.instant();
        var existing = devices.findByEmployeeIdAndInstallationId(employee.id(), data.installationId());
        if (existing.isPresent()) {
            var device = existing.get();
            if (!device.getPublicKey().equals(data.publicKey())) {
                throw BusinessRuleException.conflict(
                        "device_key_mismatch", "A chave informada não corresponde à registrada para este aparelho.");
            }
            device.seen(data.model(), data.appVersion(), now);
            return new Registration(device, false);
        }
        var status = devices.findByEmployeeIdAndStatus(employee.id(), DeviceStatus.ACTIVE)
                        .isEmpty()
                ? DeviceStatus.ACTIVE
                : DeviceStatus.PENDING;
        var device = devices.save(new Device(
                employee.id(),
                data.installationId(),
                data.publicKey(),
                data.platform(),
                data.model(),
                data.appVersion(),
                status,
                now));
        return new Registration(device, true);
    }

    @Transactional(readOnly = true)
    List<Device> list(UUID employeeId) {
        return devices.findByEmployeeIdOrderByCreatedAtDesc(employeeId);
    }

    @Transactional
    Device approve(UUID id) {
        var device = get(id);
        if (device.getStatus() == DeviceStatus.REVOKED) {
            throw BusinessRuleException.unprocessable(
                    "device_revoked", "Um aparelho revogado não pode ser aprovado; peça um novo vínculo.");
        }
        Instant now = clock.instant();
        devices.findByEmployeeIdAndStatus(device.getEmployeeId(), DeviceStatus.ACTIVE).stream()
                .filter(other -> !other.getId().equals(id))
                .forEach(other -> other.revoke(now));
        device.approve(now);
        return device;
    }

    @Transactional
    Device revoke(UUID id) {
        var device = get(id);
        if (device.getStatus() != DeviceStatus.REVOKED) {
            device.revoke(clock.instant());
            employees.find(device.getEmployeeId()).ifPresent(employee -> accounts.endSessions(employee.userId()));
        }
        return device;
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<DeviceReference> find(UUID deviceId) {
        return devices.findById(deviceId)
                .map(device -> new DeviceReference(
                        device.getId(),
                        device.getEmployeeId(),
                        device.getStatus(),
                        device.getPublicKey(),
                        device.getCreatedAt()));
    }

    @Override
    @Transactional(readOnly = true)
    public boolean isRecentReplacement(UUID deviceId, Instant at) {
        return devices.findById(deviceId)
                .filter(device -> device.getCreatedAt().isAfter(at.minus(REPLACEMENT_WINDOW)))
                .map(device ->
                        devices.existsByEmployeeIdAndCreatedAtBefore(device.getEmployeeId(), device.getCreatedAt()))
                .orElse(false);
    }

    @Override
    @Transactional(readOnly = true)
    public boolean verifySignature(UUID deviceId, byte[] message, String signature) {
        return devices.findById(deviceId)
                .map(device -> DeviceKeys.verify(device.getPublicKey(), message, signature))
                .orElse(false);
    }

    private Device get(UUID id) {
        return devices.findById(id).orElseThrow(() -> new ResourceNotFoundException("Aparelho não encontrado."));
    }

    record DeviceData(
            String installationId, String publicKey, DevicePlatform platform, String model, String appVersion) {}

    record Registration(Device device, boolean created) {}
}
