CREATE TABLE devices (
    id              UUID PRIMARY KEY,
    employee_id     UUID         NOT NULL REFERENCES employees (id),
    installation_id VARCHAR(64)  NOT NULL,
    public_key      VARCHAR(64)  NOT NULL,
    platform        VARCHAR(16)  NOT NULL,
    model           VARCHAR(100),
    app_version     VARCHAR(32),
    status          VARCHAR(16)  NOT NULL,
    created_at      TIMESTAMPTZ  NOT NULL,
    last_seen_at    TIMESTAMPTZ  NOT NULL,
    approved_at     TIMESTAMPTZ,
    revoked_at      TIMESTAMPTZ,
    version         BIGINT       NOT NULL DEFAULT 0,
    CONSTRAINT uq_devices_installation UNIQUE (employee_id, installation_id),
    CONSTRAINT ck_devices_status CHECK (status IN ('ACTIVE', 'PENDING', 'REVOKED')),
    CONSTRAINT ck_devices_platform CHECK (platform IN ('ANDROID', 'IOS', 'WEB'))
);

CREATE INDEX ix_devices_employee ON devices (employee_id);
