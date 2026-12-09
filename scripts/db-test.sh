#!/usr/bin/env bash
# Runs the database migrations and security tests on a throwaway local Postgres (never the real project).
# Needs PostgreSQL 15+ installed (Claude's workspace has it). Usage: npm run test:db
set -euo pipefail
PGBIN=$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)
DIR=$(mktemp -d)
PORT=54329
RUN=""; [ "$(id -u)" = "0" ] && { chown postgres "$DIR"; RUN="runuser -u postgres --"; }
cleanup() { $RUN "$PGBIN/pg_ctl" -D "$DIR/data" -m immediate stop >/dev/null 2>&1 || true; rm -rf "$DIR"; }
trap cleanup EXIT
$RUN "$PGBIN/initdb" -D "$DIR/data" -U postgres --auth=trust >/dev/null
$RUN "$PGBIN/pg_ctl" -D "$DIR/data" -o "-p $PORT -k $DIR -c listen_addresses=''" -l "$DIR/log" -w start >/dev/null
P="$PGBIN/psql -h $DIR -p $PORT -U postgres -d postgres -v ON_ERROR_STOP=1 -q"
$RUN $P -f supabase/tests/00_stub_supabase.sql >/dev/null
# MIGRATIONS lets us test another order, e.g. the live order (0001, 0003, then 0002).
for f in ${MIGRATIONS:-supabase/migrations/*.sql}; do $RUN $P -f "$f" >/dev/null; done
for t in supabase/tests/[1-9]*.sql; do
  $RUN $P -f "$t" 2>&1 | grep -E "PASS|FAIL|passed|ERROR" | sed 's/^psql:[^:]*:[0-9]*: //'
done
