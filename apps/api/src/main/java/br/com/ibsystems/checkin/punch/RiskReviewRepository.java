package br.com.ibsystems.checkin.punch;

import java.util.Collection;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

interface RiskReviewRepository extends JpaRepository<RiskReview, UUID> {

    List<RiskReview> findByPunchIdOrderByReviewedAtDesc(UUID punchId);

    List<RiskReview> findByPunchIdIn(Collection<UUID> punchIds);
}
