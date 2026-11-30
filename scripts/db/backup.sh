#!/usr/bin/env bash
set -euo pipefail
umask 077

: "${DATABASE_URL:?DATABASE_URL is required}"
backup_file="${1:-byphixel-$(date -u +%Y%m%dT%H%M%SZ).dump}"

command -v pg_dump >/dev/null || { echo "pg_dump is required" >&2; exit 1; }
command -v pg_restore >/dev/null || { echo "pg_restore is required" >&2; exit 1; }
if [[ -e "$backup_file" ]]; then
  echo "Refusing to overwrite existing backup: $backup_file" >&2
  exit 1
fi

temporary="$(mktemp "${backup_file}.partial.XXXXXX")"
trap 'rm -f -- "$temporary"' EXIT
pg_dump --format=custom --no-owner --no-acl "$DATABASE_URL" --file="$temporary"
pg_restore --list "$temporary" >/dev/null
mv -- "$temporary" "$backup_file"
trap - EXIT
echo "Backup created and archive index verified: $backup_file"
