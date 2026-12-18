CREATE TABLE roles (
    code        VARCHAR(32) PRIMARY KEY,
    description VARCHAR(120) NOT NULL
);

INSERT INTO roles (code, description) VALUES
    ('ADMIN', 'Administrador do sistema'),
    ('SUPERVISOR', 'Supervisor de equipe'),
    ('EMPLOYEE', 'Funcionário');

CREATE TABLE users (
    id                    UUID PRIMARY KEY,
    cpf                   VARCHAR(11)  NOT NULL,
    registration          VARCHAR(32),
    full_name             VARCHAR(160) NOT NULL,
    email                 VARCHAR(254),
    password_hash         VARCHAR(100) NOT NULL,
    status                VARCHAR(16)  NOT NULL,
    failed_login_attempts INTEGER      NOT NULL DEFAULT 0,
    locked_until          TIMESTAMPTZ,
    password_changed_at   TIMESTAMPTZ  NOT NULL,
    last_login_at         TIMESTAMPTZ,
    created_at            TIMESTAMPTZ  NOT NULL,
    updated_at            TIMESTAMPTZ  NOT NULL,
    version               BIGINT       NOT NULL DEFAULT 0,
    CONSTRAINT uk_users_cpf UNIQUE (cpf),
    CONSTRAINT uk_users_registration UNIQUE (registration),
    CONSTRAINT ck_users_cpf_digits CHECK (cpf ~ '^[0-9]{11}$'),
    CONSTRAINT ck_users_status CHECK (status IN ('ACTIVE', 'INACTIVE')),
    CONSTRAINT ck_users_failed_attempts CHECK (failed_login_attempts >= 0)
);

CREATE TABLE user_roles (
    user_id UUID        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    role    VARCHAR(32) NOT NULL REFERENCES roles (code),
    PRIMARY KEY (user_id, role)
);
