CREATE TABLE employee_locations (
    id               UUID PRIMARY KEY,
    employee_id      UUID        NOT NULL REFERENCES employees (id),
    work_location_id UUID        NOT NULL REFERENCES work_locations (id),
    valid_from       DATE        NOT NULL,
    valid_until      DATE,
    created_at       TIMESTAMPTZ NOT NULL,
    updated_at       TIMESTAMPTZ NOT NULL,
    version          BIGINT      NOT NULL DEFAULT 0,
    CONSTRAINT ck_employee_locations_validity CHECK (valid_until IS NULL OR valid_until >= valid_from)
);

CREATE INDEX ix_employee_locations_employee ON employee_locations (employee_id);
CREATE INDEX ix_employee_locations_work_location ON employee_locations (work_location_id);
