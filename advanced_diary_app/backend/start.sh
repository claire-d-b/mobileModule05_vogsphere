set -a; . ./.env; set +a
podman rm -f diary-postgres 2>/dev/null
podman run -d --name diary-postgres \
  -e POSTGRES_USER="$DB_USER" -e POSTGRES_PASSWORD="$DB_PASSWORD" -e POSTGRES_DB="$DB_NAME" \
  -p "$DB_HOST":"$DB_PORT":5432 -v diary-pgdata:/var/lib/postgresql/data \
  docker.io/library/postgres:16