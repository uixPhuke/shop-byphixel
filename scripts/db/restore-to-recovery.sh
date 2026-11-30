#!/usr/bin/env bash
set -euo pipefail

: "${RECOVERY_DATABASE_URL:?RECOVERY_DATABASE_URL is required}"
: "${DATABASE_URL:?DATABASE_URL is required to compare source and recovery identities}"
: "${RECOVERY_RESTORE_ACK:?Set RECOVERY_RESTORE_ACK=restore-to-isolated-recovery-database}"
if [[ "$RECOVERY_RESTORE_ACK" != "restore-to-isolated-recovery-database" ]]; then
  echo "Recovery restore acknowledgement did not match" >&2
  exit 1
fi

backup_file="${1:?Pass the backup archive path}"
[[ -f "$backup_file" ]] || { echo "Backup archive not found: $backup_file" >&2; exit 1; }
command -v pg_restore >/dev/null || { echo "pg_restore is required" >&2; exit 1; }
command -v psql >/dev/null || { echo "psql is required" >&2; exit 1; }

source_identity="$(psql "$DATABASE_URL" -X -Atqc "select current_database() || '@' || coalesce(inet_server_addr()::text, 'local')")"
recovery_identity="$(psql "$RECOVERY_DATABASE_URL" -X -Atqc "select current_database() || '@' || coalesce(inet_server_addr()::text, 'local')")"
if [[ "$source_identity" == "$recovery_identity" ]]; then
  echo "Refusing to restore into the source database" >&2
  exit 1
fi

pg_restore --list "$backup_file" >/dev/null
dump_server_major="$(pg_restore --list "$backup_file" | sed -nE 's/^; *Dumped from database version:? *([0-9]+).*/\1/p' | head -n 1)"
recovery_server_version="$(psql "$RECOVERY_DATABASE_URL" -X -Atqc 'show server_version_num')"
recovery_server_major="$((recovery_server_version / 10000))"
restore_client_major="$(pg_restore --version | sed -E 's/.* ([0-9]+)(\..*)?$/\1/')"
if [[ -z "$dump_server_major" || "$dump_server_major" != "$recovery_server_major" || "$restore_client_major" != "$recovery_server_major" ]]; then
  echo "Backup, restore client, and recovery database must use the same PostgreSQL major version" >&2
  exit 1
fi
pg_restore --no-owner --no-acl --clean --if-exists --dbname="$RECOVERY_DATABASE_URL" "$backup_file"
psql "$RECOVERY_DATABASE_URL" -X -v ON_ERROR_STOP=1 -Atqc \
  "select 'products=' || count(*) from products; select 'markets=' || count(*) from markets; select 'orders=' || count(*) from orders;"
echo "Recovery restore completed. Validate migration history and sample order totals before recording the drill."
