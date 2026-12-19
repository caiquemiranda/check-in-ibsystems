package br.com.ibsystems.checkin.punch;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;
import org.hibernate.annotations.Immutable;

@Entity
@Immutable
@Table(name = "risk_reviews")
class RiskReview {

    @Id
    private UUID id;

    @Column(name = "punch_id", nullable = false)
    private UUID punchId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ReviewDecision decision;

    @Column(nullable = false)
    private String note;

    @Column(name = "reviewer_id", nullable = false)
    private UUID reviewerId;

    @Column(name = "reviewer_name", nullable = false)
    private String reviewerName;

    @Column(name = "reviewed_at", nullable = false)
    private Instant reviewedAt;

    protected RiskReview() {}

    RiskReview(UUID punchId, ReviewDecision decision, String note, UUID reviewerId, String reviewerName, Instant at) {
        this.id = UUID.randomUUID();
        this.punchId = punchId;
        this.decision = decision;
        this.note = note;
        this.reviewerId = reviewerId;
        this.reviewerName = reviewerName;
        this.reviewedAt = at;
    }

    UUID getId() {
        return id;
    }

    UUID getPunchId() {
        return punchId;
    }

    ReviewDecision getDecision() {
        return decision;
    }

    String getNote() {
        return note;
    }

    String getReviewerName() {
        return reviewerName;
    }

    Instant getReviewedAt() {
        return reviewedAt;
    }
}
