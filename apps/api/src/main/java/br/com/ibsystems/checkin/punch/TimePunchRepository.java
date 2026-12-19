package br.com.ibsystems.checkin.punch;

import java.time.Instant;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

interface TimePunchRepository extends JpaRepository<TimePunch, UUID> {

    Optional<TimePunch> findByEventId(UUID eventId);

    Optional<TimePunch> findFirstByEmployeeIdAndLatitudeIsNotNullAndPunchedAtLessThanEqualOrderByPunchedAtDescNsrDesc(
            UUID employeeId, Instant punchedAt);

    @Query("""
            select p from TimePunch p
            where p.employeeId = :employeeId
              and p.localDateTime >= :from and p.localDateTime < :until
            order by p.punchedAt desc, p.nsr desc
            """)
    List<TimePunch> findByEmployee(UUID employeeId, LocalDateTime from, LocalDateTime until);

    @Query("""
            select p from TimePunch p
            where p.localDateTime >= :from and p.localDateTime < :until
              and (:employeeId is null or p.employeeId = :employeeId)
              and (:establishmentId is null or p.establishmentId = :establishmentId)
              and (:workLocationId is null or p.workLocationId = :workLocationId)
              and (:flaggedOnly = false or p.flagged = true)
              and p.riskScore >= :minRisk
              and (:review = 'ANY'
                or (:review = 'PENDING' and not exists (select 1 from RiskReview r where r.punchId = p.id))
                or (:review = 'REVIEWED' and exists (select 1 from RiskReview r where r.punchId = p.id)))
            """)
    Page<TimePunch> search(
            LocalDateTime from,
            LocalDateTime until,
            UUID employeeId,
            UUID establishmentId,
            UUID workLocationId,
            boolean flaggedOnly,
            int minRisk,
            String review,
            Pageable pageable);
}
