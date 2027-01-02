#!/usr/bin/env bash
# Rehearses the G1 migrations and every probe on a throwaway local PostgreSQL cluster in /tmp.
# Touches nothing managed. Needs a complete PostgreSQL 17 on PATH, e.g.
#   nix shell nixpkgs#postgresql_17 -c bash docs/evidence/g1/local/run.sh   (from the project root)
set -u
ROOT="$(pwd)"; D=/tmp/omni-g1-pg; PORT=54399
PGU=postgres; id "$PGU" >/dev/null 2>&1 || PGU=nobody
as() { if [ "$(id -u)" = 0 ]; then runuser -u "$PGU" -- "$@"; else "$@"; fi; }
as pg_ctl -D "$D/data" stop -m immediate >/dev/null 2>&1; rm -rf "$D"; mkdir -p "$D"; chmod 777 "$D"
[ "$(id -u)" = 0 ] && chown "$PGU" "$D"
as initdb -D "$D/data" -U postgres -A trust >/dev/null || exit 1
as pg_ctl -D "$D/data" -o "-p $PORT -k $D -c listen_addresses=''" -l "$D/log" -w start >/dev/null || { cat "$D/log"; exit 1; }
q() { psql -X -q -v ON_ERROR_STOP=1 -h "$D" -p "$PORT" -U postgres -d postgres "$@" 2>&1; }
probe() { printf '%-34s ' "$1"; q -f "$2" | grep -o 'G1 [A-Z v2-]*PROBES.*' | cut -c1-400; }
q -f "$ROOT/docs/evidence/g1/local/stub_auth.sql" && q -f "$ROOT/drizzle/migrations/0000_omni_g1_secure_persistence.sql" || exit 1
echo "== baseline: migration 0000 only"
probe "v1 probes"  "$ROOT/docs/evidence/g1/omni_g1_probes.sql"
probe "v1 limits"  "$ROOT/docs/evidence/g1/omni_g1_limits.sql"
MIG="${1:-$ROOT/docs/evidence/g1/proposed/0001_omni_g1_session_assurance.sql}"
q -1 -f "$MIG" || { echo "MIGRATION 0001 FAILED"; exit 1; }
echo "== after migration 0001"
probe "v1 probes (old preconditions)" "$ROOT/docs/evidence/g1/omni_g1_probes.sql"
probe "v2 probes"  "$ROOT/docs/evidence/g1/omni_g1_probes_v2.sql"
probe "v2 limits"  "$ROOT/docs/evidence/g1/omni_g1_limits_v2.sql"
probe "session probes" "$ROOT/docs/evidence/g1/omni_g1_session_probes.sql"
probe "real evidence (local only)" "$ROOT/docs/evidence/g1/local/real_evidence.sql"
q -1 -f "$ROOT/docs/evidence/g1/proposed/0002_omni_chat.sql" || { echo "MIGRATION 0002 FAILED"; exit 1; }
echo "== after migration 0002"
probe "chat probes" "$ROOT/docs/evidence/g1/omni_chat_probes.sql"
q -1 -f "$ROOT/docs/evidence/g1/proposed/0003_omni_projects.sql" || { echo "MIGRATION 0003 FAILED"; exit 1; }
echo "== after migration 0003"
probe "project probes" "$ROOT/docs/evidence/g1/omni_project_probes.sql"
probe "chat probes again" "$ROOT/docs/evidence/g1/omni_chat_probes.sql"
q -1 -f "$ROOT/docs/evidence/g1/proposed/0004_omni_missions.sql" || { echo "MIGRATION 0004 FAILED"; exit 1; }
echo "== after migration 0004"
probe "mission probes" "$ROOT/docs/evidence/g1/omni_mission_probes.sql"
echo "== leftovers after rollback (all must be 0)"
q -At -c "select (select count(*) from omni_private.owner_members)+(select count(*) from omni_private.session_revocations)+(select count(*) from omni_private.audit_events)+(select count(*) from auth.users), (select prosrc ~ 'pg_temp' from pg_proc where proname='session_evidence')"
echo "== grants on new objects"
q -At -c "select p.proname, has_function_privilege('anon',p.oid,'execute') anon, has_function_privilege('authenticated',p.oid,'execute') auth, has_function_privilege('service_role',p.oid,'execute') svc, prosecdef from pg_proc p where proname in ('session_evidence','session_expiry','revoke_sessions','is_owner','omni_g1','tg_session_revocation_stamp') order by 1"
as pg_ctl -D "$D/data" stop -m fast >/dev/null
