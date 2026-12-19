ALTER TABLE time_punches
    ADD COLUMN offline         BOOLEAN      NOT NULL DEFAULT FALSE,
    ADD COLUMN trusted_time    TIMESTAMPTZ,
    ADD COLUMN signature       VARCHAR(128),
    ADD COLUMN signature_valid BOOLEAN      NOT NULL DEFAULT FALSE,
    ALTER COLUMN flags TYPE VARCHAR(400);
