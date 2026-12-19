CREATE TABLE clients (
    id         UUID PRIMARY KEY,
    name       VARCHAR(160) NOT NULL,
    cnpj       VARCHAR(14),
    status     VARCHAR(16)  NOT NULL,
    created_at TIMESTAMPTZ  NOT NULL,
    updated_at TIMESTAMPTZ  NOT NULL,
    version    BIGINT       NOT NULL DEFAULT 0,
    CONSTRAINT uk_clients_cnpj UNIQUE (cnpj),
    CONSTRAINT ck_clients_cnpj_format CHECK (cnpj IS NULL OR cnpj ~ '^[0-9A-Z]{12}[0-9]{2}$'),
    CONSTRAINT ck_clients_status CHECK (status IN ('ACTIVE', 'INACTIVE'))
);

CREATE TABLE work_locations (
    id            UUID PRIMARY KEY,
    client_id     UUID          NOT NULL REFERENCES clients (id),
    name          VARCHAR(120)  NOT NULL,
    address_line  VARCHAR(200)  NOT NULL,
    city          VARCHAR(100)  NOT NULL,
    state         VARCHAR(2)    NOT NULL,
    latitude      NUMERIC(9, 6) NOT NULL,
    longitude     NUMERIC(9, 6) NOT NULL,
    radius_meters INTEGER       NOT NULL,
    valid_from    DATE          NOT NULL,
    valid_until   DATE,
    status        VARCHAR(16)   NOT NULL,
    created_at    TIMESTAMPTZ   NOT NULL,
    updated_at    TIMESTAMPTZ   NOT NULL,
    version       BIGINT        NOT NULL DEFAULT 0,
    center        GEOGRAPHY(POINT, 4326) GENERATED ALWAYS AS (
                      ST_SetSRID(ST_MakePoint(longitude::double precision, latitude::double precision), 4326)::geography
                  ) STORED,
    CONSTRAINT ck_work_locations_latitude CHECK (latitude BETWEEN -90 AND 90),
    CONSTRAINT ck_work_locations_longitude CHECK (longitude BETWEEN -180 AND 180),
    CONSTRAINT ck_work_locations_radius CHECK (radius_meters BETWEEN 10 AND 5000),
    CONSTRAINT ck_work_locations_state CHECK (state ~ '^[A-Z]{2}$'),
    CONSTRAINT ck_work_locations_validity CHECK (valid_until IS NULL OR valid_until >= valid_from),
    CONSTRAINT ck_work_locations_status CHECK (status IN ('ACTIVE', 'INACTIVE'))
);

CREATE INDEX ix_work_locations_client ON work_locations (client_id);
CREATE INDEX ix_work_locations_center ON work_locations USING GIST (center);
