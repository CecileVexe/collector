#!/bin/bash
set -euo pipefail

create_database() {
  psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname postgres \
    -v name="$1" -v password="$2" <<'SQL'
CREATE ROLE :"name" LOGIN PASSWORD :'password';
CREATE DATABASE :"name" OWNER :"name";
REVOKE ALL ON DATABASE :"name" FROM PUBLIC;
SQL
}

create_database catalogue "$CATALOGUE_DB_PASSWORD"
create_database notification "$NOTIFICATION_DB_PASSWORD"
create_database fraud "$FRAUD_DB_PASSWORD"
create_database keycloak "$KEYCLOAK_DB_PASSWORD"
