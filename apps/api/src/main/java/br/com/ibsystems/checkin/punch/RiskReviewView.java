package br.com.ibsystems.checkin.punch;

import java.time.Instant;
import java.util.UUID;

record RiskReviewView(UUID id, ReviewDecision decision, String note, String reviewerName, Instant reviewedAt) {

    static RiskReviewView of(RiskReview review) {
        return review == null
                ? null
                : new RiskReviewView(
                        review.getId(),
                        review.getDecision(),
                        review.getNote(),
                        review.getReviewerName(),
                        review.getReviewedAt());
    }
}
