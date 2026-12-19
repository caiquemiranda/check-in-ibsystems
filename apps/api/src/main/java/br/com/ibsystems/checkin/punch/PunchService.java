package br.com.ibsystems.checkin.punch;

import br.com.ibsystems.checkin.company.EstablishmentDirectory;
import br.com.ibsystems.checkin.device.DeviceRegistry;
import br.com.ibsystems.checkin.device.DeviceStatus;
import br.com.ibsystems.checkin.employee.EmployeeDirectory;
import br.com.ibsystems.checkin.employee.EmployeeDirectory.EmployeeReference;
import br.com.ibsystems.checkin.location.WorkplaceLocator;
import br.com.ibsystems.checkin.location.WorkplaceLocator.Coordinates;
import br.com.ibsystems.checkin.location.WorkplaceLocator.Workplace;
import br.com.ibsystems.checkin.punch.TimePunch.PunchRecord;
import br.com.ibsystems.checkin.shared.domain.ActivityStatus;
import br.com.ibsystems.checkin.shared.web.BusinessRuleException;
import br.com.ibsystems.checkin.shared.web.ResourceNotFoundException;
import jakarta.persistence.EntityManager;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.Collection;
import java.util.Comparator;
import java.util.EnumSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.function.BinaryOperator;
import java.util.stream.Collectors;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
class PunchService {

    static final BigDecimal LOW_ACCURACY_METERS = BigDecimal.valueOf(100);
    static final Duration CLOCK_TOLERANCE = Duration.ofMinutes(5);
    static final Duration FUTURE_TOLERANCE = Duration.ofSeconds(30);
    static final int MAX_RANGE_DAYS = 93;

    private final TimePunchRepository punches;
    private final NsrSequenceRepository sequences;
    private final EmployeeDirectory employees;
    private final EstablishmentDirectory establishments;
    private final DeviceRegistry devices;
    private final WorkplaceLocator workplaces;
    private final Clock clock;
    private final EntityManager entityManager;
    private final RiskReviewRepository reviews;

    PunchService(
            TimePunchRepository punches,
            NsrSequenceRepository sequences,
            EmployeeDirectory employees,
            EstablishmentDirectory establishments,
            DeviceRegistry devices,
            WorkplaceLocator workplaces,
            Clock clock,
            EntityManager entityManager,
            RiskReviewRepository reviews) {
        this.punches = punches;
        this.sequences = sequences;
        this.employees = employees;
        this.establishments = establishments;
        this.devices = devices;
        this.workplaces = workplaces;
        this.clock = clock;
        this.entityManager = entityManager;
        this.reviews = reviews;
    }

    @Transactional
    Recorded record(UUID userId, PunchCommand command) {
        var employee = currentEmployee(userId);
        var device = devices.find(command.deviceId())
                .filter(candidate -> candidate.employeeId().equals(employee.id()))
                .orElseThrow(() -> BusinessRuleException.unprocessable(
                        "unknown_device", "Aparelho não vinculado a este funcionário."));
        if (device.status() == DeviceStatus.REVOKED) {
            throw BusinessRuleException.unprocessable(
                    "device_revoked", "Este aparelho foi revogado. Procure o administrador.");
        }
        var establishment = establishments
                .findActive(employee.establishmentId())
                .orElseThrow(() -> BusinessRuleException.unprocessable(
                        "inactive_establishment", "O estabelecimento do funcionário está inativo."));

        sequences.createIfMissing(establishment.id(), NsrSequence.GENESIS_HASH);
        var sequence = sequences.lock(establishment.id()).orElseThrow();

        var existing = punches.findByEventId(command.eventId());
        if (existing.isPresent()) {
            if (!existing.get().getEmployeeId().equals(employee.id())) {
                throw BusinessRuleException.conflict("event_conflict", "Identificador de marcação já utilizado.");
            }
            return new Recorded(existing.get(), false);
        }

        var flags = EnumSet.noneOf(PunchFlag.class);
        var receivedAt = clock.instant().truncatedTo(ChronoUnit.MICROS);
        var capturedAt = command.capturedAt().truncatedTo(ChronoUnit.MICROS);
        var trustedTime =
                command.trustedTime() == null ? null : command.trustedTime().truncatedTo(ChronoUnit.MICROS);
        var punchedAt = eventTime(command.offline(), capturedAt, trustedTime, receivedAt, flags);
        var zone = ZoneId.of(establishment.timeZone());
        var localDateTime = LocalDateTime.ofInstant(punchedAt, zone);

        var latitude = scale(command.latitude(), 6);
        var longitude = scale(command.longitude(), 6);
        var accuracy = scale(command.accuracyMeters(), 1);
        var hasPoint = command.locationStatus() == LocationStatus.GRANTED && latitude != null && longitude != null;
        var workplace = workplaces
                .locate(
                        employee.id(),
                        localDateTime.toLocalDate(),
                        hasPoint ? new Coordinates(latitude.doubleValue(), longitude.doubleValue()) : null)
                .orElse(null);

        if (!hasPoint) {
            flags.add(PunchFlag.NO_LOCATION);
        }
        if (workplace == null) {
            flags.add(PunchFlag.NO_ASSIGNMENT);
        } else if (Boolean.FALSE.equals(workplace.inside())) {
            flags.add(PunchFlag.OUTSIDE_GEOFENCE);
        }
        if (hasPoint && accuracy != null && accuracy.compareTo(LOW_ACCURACY_METERS) > 0) {
            flags.add(PunchFlag.LOW_ACCURACY);
        }
        if (command.mockLocation()) {
            flags.add(PunchFlag.MOCK_LOCATION);
        }
        if (device.status() == DeviceStatus.PENDING) {
            flags.add(PunchFlag.UNVERIFIED_DEVICE);
        }
        if (devices.isRecentReplacement(device.id(), receivedAt)) {
            flags.add(PunchFlag.NEW_DEVICE);
        }
        if (hasPoint && travelledImprobably(employee.id(), latitude, longitude, punchedAt)) {
            flags.add(PunchFlag.IMPROBABLE_TRAVEL);
        }
        var signatureValid = devices.verifySignature(device.id(), PunchSignature.message(command), command.signature());
        if (!signatureValid) {
            flags.add(PunchFlag.INVALID_SIGNATURE);
        }

        var record = new PunchRecord(
                establishment.id(),
                employee.id(),
                device.id(),
                command.eventId(),
                punchedAt,
                localDateTime,
                establishment.timeZone(),
                capturedAt,
                receivedAt,
                hasPoint ? latitude : null,
                hasPoint ? longitude : null,
                hasPoint ? accuracy : null,
                command.locationStatus(),
                workplace == null ? null : workplace.workLocationId(),
                workplace == null || workplace.distanceMeters() == null
                        ? null
                        : scale(BigDecimal.valueOf(workplace.distanceMeters()), 1),
                workplace == null ? null : workplace.inside(),
                command.offline(),
                trustedTime,
                command.signature(),
                signatureValid,
                flags);
        var punch = punches.saveAndFlush(new TimePunch(record, sequence.next(), sequence.lastHash()));
        sequence.advance(punch.getNsr(), punch.getHash());
        entityManager.detach(punch);
        return new Recorded(punches.findById(punch.getId()).orElseThrow(), true);
    }

    private boolean travelledImprobably(UUID employeeId, BigDecimal latitude, BigDecimal longitude, Instant at) {
        return punches.findFirstByEmployeeIdAndLatitudeIsNotNullAndPunchedAtLessThanEqualOrderByPunchedAtDescNsrDesc(
                        employeeId, at)
                .filter(previous -> Travel.improbable(
                        previous.getLatitude(),
                        previous.getLongitude(),
                        previous.getPunchedAt(),
                        latitude,
                        longitude,
                        at))
                .isPresent();
    }

    private static Instant eventTime(
            boolean offline, Instant capturedAt, Instant trustedTime, Instant receivedAt, Set<PunchFlag> flags) {
        if (!offline) {
            if (Duration.between(capturedAt, receivedAt).abs().compareTo(CLOCK_TOLERANCE) > 0) {
                flags.add(PunchFlag.CLOCK_DIVERGENCE);
            }
            return receivedAt.truncatedTo(ChronoUnit.SECONDS);
        }
        flags.add(PunchFlag.OFFLINE);
        Instant reference = trustedTime;
        if (reference == null) {
            flags.add(PunchFlag.CLOCK_UNTRUSTED);
            reference = capturedAt;
        } else if (Duration.between(capturedAt, trustedTime).abs().compareTo(CLOCK_TOLERANCE) > 0) {
            flags.add(PunchFlag.CLOCK_DIVERGENCE);
        }
        if (reference.isAfter(receivedAt.plus(FUTURE_TOLERANCE))) {
            flags.add(PunchFlag.CLOCK_DIVERGENCE);
            reference = receivedAt;
        }
        return reference.truncatedTo(ChronoUnit.SECONDS);
    }

    @Transactional(readOnly = true)
    List<PunchView> mine(UUID userId, LocalDate from, LocalDate to) {
        var employee = currentEmployee(userId);
        validateRange(from, to);
        return describe(punches.findByEmployee(
                employee.id(), from.atStartOfDay(), to.plusDays(1).atStartOfDay()));
    }

    @Transactional(readOnly = true)
    Page<PunchView> search(PunchFilter filter, Pageable pageable) {
        validateRange(filter.from(), filter.to());
        var page = punches.search(
                filter.from().atStartOfDay(),
                filter.to().plusDays(1).atStartOfDay(),
                filter.employeeId(),
                filter.establishmentId(),
                filter.workLocationId(),
                filter.flaggedOnly(),
                filter.minRisk(),
                filter.review().name(),
                pageable);
        var views = describe(page.getContent()).iterator();
        return page.map(punch -> views.next());
    }

    @Transactional(readOnly = true)
    PunchView get(UUID id) {
        return describe(List.of(punches.findById(id)
                        .orElseThrow(() -> new ResourceNotFoundException("Marcação não encontrada."))))
                .getFirst();
    }

    PunchView view(TimePunch punch) {
        return describe(List.of(punch)).getFirst();
    }

    private List<PunchView> describe(Collection<TimePunch> found) {
        Map<UUID, EmployeeReference> employeesById = employees.findAll(
                found.stream().map(TimePunch::getEmployeeId).distinct().toList());
        Map<UUID, Workplace> workplacesById = workplaces.describe(found.stream()
                .map(TimePunch::getWorkLocationId)
                .filter(Objects::nonNull)
                .distinct()
                .toList());
        Map<UUID, RiskReview> latestReviews =
                reviews.findByPunchIdIn(found.stream().map(TimePunch::getId).toList()).stream()
                        .collect(Collectors.toMap(
                                RiskReview::getPunchId,
                                review -> review,
                                BinaryOperator.maxBy(Comparator.comparing(RiskReview::getReviewedAt))));
        return found.stream()
                .map(punch -> PunchView.of(
                        punch,
                        employeesById.get(punch.getEmployeeId()),
                        punch.getWorkLocationId() == null ? null : workplacesById.get(punch.getWorkLocationId()),
                        latestReviews.get(punch.getId())))
                .toList();
    }

    private EmployeeReference currentEmployee(UUID userId) {
        return employees
                .findByUserId(userId)
                .filter(candidate -> candidate.status() == ActivityStatus.ACTIVE)
                .orElseThrow(() -> BusinessRuleException.unprocessable(
                        "not_an_employee", "O usuário não está vinculado a um funcionário ativo."));
    }

    private static void validateRange(LocalDate from, LocalDate to) {
        if (to.isBefore(from) || ChronoUnit.DAYS.between(from, to) >= MAX_RANGE_DAYS) {
            throw BusinessRuleException.unprocessable(
                    "invalid_period", "Informe um período de até %d dias.".formatted(MAX_RANGE_DAYS));
        }
    }

    private static BigDecimal scale(Double value, int digits) {
        return value == null ? null : scale(BigDecimal.valueOf(value), digits);
    }

    private static BigDecimal scale(BigDecimal value, int digits) {
        return value == null ? null : value.setScale(digits, RoundingMode.HALF_UP);
    }

    record PunchCommand(
            UUID eventId,
            UUID deviceId,
            Instant capturedAt,
            Double latitude,
            Double longitude,
            Double accuracyMeters,
            LocationStatus locationStatus,
            boolean mockLocation,
            boolean offline,
            Instant trustedTime,
            String signature) {}

    record PunchFilter(
            LocalDate from,
            LocalDate to,
            UUID employeeId,
            UUID establishmentId,
            UUID workLocationId,
            boolean flaggedOnly,
            int minRisk,
            ReviewStatus review) {}

    record Recorded(TimePunch punch, boolean created) {}
}
