(
set -eu

case "$YUKTI_DB_APP_PASSWORD" in
    *[!a-fA-F0-9]*|'') echo "YUKTI_DB_APP_PASSWORD must contain only hexadecimal characters." >&2; exit 1 ;;
esac
if [ "${#YUKTI_DB_APP_PASSWORD}" -lt 32 ]; then
    echo "YUKTI_DB_APP_PASSWORD must contain at least 32 hexadecimal characters." >&2
    exit 1
fi

psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname postgres <<'SQL'
\getenv app_password YUKTI_DB_APP_PASSWORD
CREATE ROLE yuktione_app WITH LOGIN PASSWORD :'app_password' NOSUPERUSER NOCREATEDB NOCREATEROLE;
CREATE DATABASE yuktione OWNER yuktione_app;
REVOKE CONNECT ON DATABASE yuktione FROM PUBLIC;
SQL
)
