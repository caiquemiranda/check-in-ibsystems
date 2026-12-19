package br.com.ibsystems.checkin.punch;

public enum RiskLevel {
    NORMAL,
    ATTENTION,
    REVIEW,
    PRIORITY;

    static RiskLevel of(int score) {
        if (score >= 70) {
            return PRIORITY;
        }
        if (score >= 40) {
            return REVIEW;
        }
        if (score >= 20) {
            return ATTENTION;
        }
        return NORMAL;
    }
}
