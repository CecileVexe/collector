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

for name in catalogue notification fraud keycloak; do
  variable="${name^^}_DB_PASSWORD"
  if [ -n "${!variable:-}" ]; then
    create_database "$name" "${!variable}"
  fi
done
