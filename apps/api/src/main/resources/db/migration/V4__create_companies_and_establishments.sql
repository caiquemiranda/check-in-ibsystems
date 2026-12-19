CREATE TABLE companies (
    id         UUID PRIMARY KEY,
    legal_name VARCHAR(160) NOT NULL,
    trade_name VARCHAR(160),
    cnpj       VARCHAR(14)  NOT NULL,
    status     VARCHAR(16)  NOT NULL,
    created_at TIMESTAMPTZ  NOT NULL,
    updated_at TIMESTAMPTZ  NOT NULL,
    version    BIGINT       NOT NULL DEFAULT 0,
    CONSTRAINT uk_companies_cnpj UNIQUE (cnpj),
    CONSTRAINT ck_companies_cnpj_format CHECK (cnpj ~ '^[0-9A-Z]{12}[0-9]{2}$'),
    CONSTRAINT ck_companies_status CHECK (status IN ('ACTIVE', 'INACTIVE'))
);

CREATE TABLE establishments (
    id           UUID PRIMARY KEY,
    company_id   UUID         NOT NULL REFERENCES companies (id),
    name         VARCHAR(120) NOT NULL,
    cnpj         VARCHAR(14),
    address_line VARCHAR(200) NOT NULL,
    city         VARCHAR(100) NOT NULL,
    state        VARCHAR(2)   NOT NULL,
    postal_code  VARCHAR(8),
    time_zone    VARCHAR(64)  NOT NULL,
    status       VARCHAR(16)  NOT NULL,
    created_at   TIMESTAMPTZ  NOT NULL,
    updated_at   TIMESTAMPTZ  NOT NULL,
    version      BIGINT       NOT NULL DEFAULT 0,
    CONSTRAINT uk_establishments_cnpj UNIQUE (cnpj),
    CONSTRAINT ck_establishments_cnpj_format CHECK (cnpj IS NULL OR cnpj ~ '^[0-9A-Z]{12}[0-9]{2}$'),
    CONSTRAINT ck_establishments_state CHECK (state ~ '^[A-Z]{2}$'),
    CONSTRAINT ck_establishments_postal_code CHECK (postal_code IS NULL OR postal_code ~ '^[0-9]{8}$'),
    CONSTRAINT ck_establishments_status CHECK (status IN ('ACTIVE', 'INACTIVE'))
);

CREATE INDEX ix_establishments_company ON establishments (company_id);
