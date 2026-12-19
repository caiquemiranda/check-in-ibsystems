package br.com.ibsystems.checkin.punch;

import br.com.ibsystems.checkin.employee.EmployeeDirectory.EmployeeReference;
import br.com.ibsystems.checkin.location.WorkplaceLocator.Workplace;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

record PunchView(
        UUID id,
        long nsr,
        UUID eventId,
        UUID employeeId,
        String employeeName,
        String employeeRegistration,
        UUID establishmentId,
        UUID deviceId,
        Instant punchedAt,
        LocalDateTime localDateTime,
        String timeZone,
        Instant capturedAt,
        Instant receivedAt,
        BigDecimal latitude,
        BigDecimal longitude,
        BigDecimal accuracyMeters,
        LocationStatus locationStatus,
        UUID workLocationId,
        String workLocationName,
        String clientName,
        Integer radiusMeters,
        BigDecimal distanceMeters,
        Boolean insideGeofence,
        boolean offline,
        Instant trustedTime,
        boolean signatureValid,
        List<PunchFlag> flags,
        int riskScore,
        RiskLevel riskLevel,
        RiskReviewView review,
        String previousHash,
        String hash) {

    static PunchView of(TimePunch punch, EmployeeReference employee, Workplace workplace, RiskReview review) {
        return new PunchView(
                punch.getId(),
                punch.getNsr(),
                punch.getEventId(),
                punch.getEmployeeId(),
                employee == null ? null : employee.fullName(),
                employee == null ? null : employee.registration(),
                punch.getEstablishmentId(),
                punch.getDeviceId(),
                punch.getPunchedAt(),
                punch.getLocalDateTime(),
                punch.getTimeZone(),
                punch.getCapturedAt(),
                punch.getReceivedAt(),
                punch.getLatitude(),
                punch.getLongitude(),
                punch.getAccuracyMeters(),
                punch.getLocationStatus(),
                punch.getWorkLocationId(),
                workplace == null ? null : workplace.name(),
                workplace == null ? null : workplace.clientName(),
                workplace == null ? null : workplace.radiusMeters(),
                punch.getDistanceMeters(),
                punch.getInsideGeofence(),
                punch.isOffline(),
                punch.getTrustedTime(),
                punch.isSignatureValid(),
                punch.getFlags().stream().sorted().toList(),
                punch.getRiskScore(),
                RiskLevel.of(punch.getRiskScore()),
                RiskReviewView.of(review),
                punch.getPreviousHash(),
                punch.getHash());
    }
}
