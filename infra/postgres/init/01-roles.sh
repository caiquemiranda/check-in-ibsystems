#!/usr/bin/env bash
set -euo pipefail

psql -v ON_ERROR_STOP=1 \
  --username "$POSTGRES_USER" \
  --dbname "$POSTGRES_DB" \
  --set migration_password="$CHECKIN_MIGRATION_PASSWORD" \
  --set app_password="$CHECKIN_APP_PASSWORD" <<-'EOSQL'
  CREATE ROLE checkin_migration LOGIN PASSWORD :'migration_password';
  CREATE ROLE checkin_app LOGIN PASSWORD :'app_password';

  CREATE EXTENSION IF NOT EXISTS postgis;
  CREATE EXTENSION IF NOT EXISTS pgcrypto;

  CREATE SCHEMA checkin AUTHORIZATION checkin_migration;
  REVOKE ALL ON SCHEMA public FROM PUBLIC;
  GRANT USAGE ON SCHEMA public TO checkin_migration, checkin_app;
  GRANT USAGE ON SCHEMA checkin TO checkin_app;

  ALTER ROLE checkin_migration SET search_path = checkin, public;
  ALTER ROLE checkin_app SET search_path = checkin, public;
EOSQL
