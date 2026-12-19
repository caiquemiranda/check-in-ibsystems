CREATE TABLE employees (
    id               UUID PRIMARY KEY,
    user_id          UUID         NOT NULL REFERENCES users (id),
    establishment_id UUID         NOT NULL REFERENCES establishments (id),
    supervisor_id    UUID REFERENCES employees (id),
    full_name        VARCHAR(160) NOT NULL,
    cpf              VARCHAR(11)  NOT NULL,
    registration     VARCHAR(32)  NOT NULL,
    pis              VARCHAR(11),
    job_title        VARCHAR(100) NOT NULL,
    department       VARCHAR(100),
    admission_date   DATE         NOT NULL,
    status           VARCHAR(16)  NOT NULL,
    created_at       TIMESTAMPTZ  NOT NULL,
    updated_at       TIMESTAMPTZ  NOT NULL,
    version          BIGINT       NOT NULL DEFAULT 0,
    CONSTRAINT uk_employees_user UNIQUE (user_id),
    CONSTRAINT uk_employees_cpf UNIQUE (cpf),
    CONSTRAINT uk_employees_registration UNIQUE (registration),
    CONSTRAINT uk_employees_pis UNIQUE (pis),
    CONSTRAINT ck_employees_cpf_digits CHECK (cpf ~ '^[0-9]{11}$'),
    CONSTRAINT ck_employees_pis_digits CHECK (pis IS NULL OR pis ~ '^[0-9]{11}$'),
    CONSTRAINT ck_employees_not_own_supervisor CHECK (supervisor_id IS NULL OR supervisor_id <> id),
    CONSTRAINT ck_employees_status CHECK (status IN ('ACTIVE', 'INACTIVE'))
);

CREATE INDEX ix_employees_establishment ON employees (establishment_id);
CREATE INDEX ix_employees_supervisor ON employees (supervisor_id);
CREATE INDEX ix_employees_full_name ON employees (lower(full_name));
