CREATE TABLE nsr_sequences (
    establishment_id UUID PRIMARY KEY REFERENCES establishments (id),
    last_nsr         BIGINT      NOT NULL,
    last_hash        VARCHAR(64) NOT NULL
);

CREATE TABLE time_punches (
    id               UUID PRIMARY KEY,
    establishment_id UUID          NOT NULL REFERENCES establishments (id),
    nsr              BIGINT        NOT NULL,
    employee_id      UUID          NOT NULL REFERENCES employees (id),
    device_id        UUID REFERENCES devices (id),
    event_id         UUID          NOT NULL,
    punched_at       TIMESTAMPTZ   NOT NULL,
    local_date_time  TIMESTAMP     NOT NULL,
    time_zone        VARCHAR(64)   NOT NULL,
    captured_at      TIMESTAMPTZ   NOT NULL,
    received_at      TIMESTAMPTZ   NOT NULL,
    latitude         NUMERIC(9, 6),
    longitude        NUMERIC(9, 6),
    accuracy_meters  NUMERIC(8, 1),
    location_status  VARCHAR(16)   NOT NULL,
    work_location_id UUID REFERENCES work_locations (id),
    distance_meters  NUMERIC(10, 1),
    inside_geofence  BOOLEAN,
    flags            VARCHAR(200)  NOT NULL,
    flagged          BOOLEAN       NOT NULL,
    previous_hash    VARCHAR(64)   NOT NULL,
    hash             VARCHAR(64)   NOT NULL,
    CONSTRAINT uq_time_punches_event UNIQUE (event_id),
    CONSTRAINT uq_time_punches_nsr UNIQUE (establishment_id, nsr),
    CONSTRAINT ck_time_punches_nsr CHECK (nsr > 0),
    CONSTRAINT ck_time_punches_location_status CHECK (location_status IN ('GRANTED', 'DENIED', 'UNAVAILABLE'))
);

CREATE INDEX ix_time_punches_employee_time ON time_punches (employee_id, punched_at DESC);
CREATE INDEX ix_time_punches_establishment_time ON time_punches (establishment_id, punched_at DESC);
CREATE INDEX ix_time_punches_flagged ON time_punches (punched_at DESC) WHERE flagged;

CREATE FUNCTION reject_time_punch_changes() RETURNS trigger
    LANGUAGE plpgsql AS
$$
BEGIN
    RAISE EXCEPTION 'time_punches is append-only: % is not allowed', TG_OP
        USING ERRCODE = 'insufficient_privilege';
END
$$;

CREATE TRIGGER tr_time_punches_immutable
    BEFORE UPDATE OR DELETE ON time_punches
    FOR EACH ROW EXECUTE FUNCTION reject_time_punch_changes();

CREATE TRIGGER tr_time_punches_no_truncate
    BEFORE TRUNCATE ON time_punches
    FOR EACH STATEMENT EXECUTE FUNCTION reject_time_punch_changes();

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = '${app_role}') THEN
        EXECUTE format('REVOKE UPDATE, DELETE, TRUNCATE ON %I.time_punches FROM %I', current_schema(), '${app_role}');
        EXECUTE format('REVOKE DELETE, TRUNCATE ON %I.nsr_sequences FROM %I', current_schema(), '${app_role}');
    END IF;
END
$$;
