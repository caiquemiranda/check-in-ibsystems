CREATE TABLE risk_reviews (
    id            UUID PRIMARY KEY,
    punch_id      UUID         NOT NULL REFERENCES time_punches (id),
    decision      VARCHAR(20)  NOT NULL CHECK (decision IN ('LEGITIMATE', 'IRREGULAR')),
    note          VARCHAR(1000) NOT NULL,
    reviewer_id   UUID         NOT NULL REFERENCES users (id),
    reviewer_name VARCHAR(150) NOT NULL,
    reviewed_at   TIMESTAMPTZ  NOT NULL
);

CREATE INDEX ix_risk_reviews_punch ON risk_reviews (punch_id, reviewed_at DESC);

CREATE FUNCTION reject_risk_review_changes() RETURNS trigger
    LANGUAGE plpgsql AS
$$
BEGIN
    RAISE EXCEPTION 'risk_reviews is append-only: % is not allowed', TG_OP
        USING ERRCODE = 'insufficient_privilege';
END
$$;

CREATE TRIGGER tr_risk_reviews_immutable
    BEFORE UPDATE OR DELETE ON risk_reviews
    FOR EACH ROW EXECUTE FUNCTION reject_risk_review_changes();

CREATE TRIGGER tr_risk_reviews_no_truncate
    BEFORE TRUNCATE ON risk_reviews
    FOR EACH STATEMENT EXECUTE FUNCTION reject_risk_review_changes();

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = '${app_role}') THEN
        EXECUTE format('REVOKE UPDATE, DELETE, TRUNCATE ON %I.risk_reviews FROM %I', current_schema(), '${app_role}');
    END IF;
END
$$;
