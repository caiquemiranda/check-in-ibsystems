package br.com.ibsystems.checkin.punch;

import br.com.ibsystems.checkin.shared.web.BusinessRuleException;
import br.com.ibsystems.checkin.shared.web.ResourceNotFoundException;
import java.time.Clock;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
class RiskReviewService {

    static final int REVIEWABLE_SCORE = 20;

    private final TimePunchRepository punches;
    private final RiskReviewRepository reviews;
    private final Clock clock;

    RiskReviewService(TimePunchRepository punches, RiskReviewRepository reviews, Clock clock) {
        this.punches = punches;
        this.reviews = reviews;
        this.clock = clock;
    }

    @Transactional
    RiskReviewView review(UUID punchId, UUID reviewerId, String reviewerName, ReviewDecision decision, String note) {
        var punch =
                punches.findById(punchId).orElseThrow(() -> new ResourceNotFoundException("Marcação não encontrada."));
        if (punch.getRiskScore() < REVIEWABLE_SCORE) {
            throw BusinessRuleException.unprocessable(
                    "not_reviewable", "Somente marcações com risco a partir de Atenção podem ser analisadas.");
        }
        var review =
                reviews.save(new RiskReview(punchId, decision, note.trim(), reviewerId, reviewerName, clock.instant()));
        return RiskReviewView.of(review);
    }

    @Transactional(readOnly = true)
    List<RiskReviewView> history(UUID punchId) {
        if (!punches.existsById(punchId)) {
            throw new ResourceNotFoundException("Marcação não encontrada.");
        }
        return reviews.findByPunchIdOrderByReviewedAtDesc(punchId).stream()
                .map(RiskReviewView::of)
                .toList();
    }
}
