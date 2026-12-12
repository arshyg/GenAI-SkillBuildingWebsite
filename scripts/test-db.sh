#!/usr/bin/env bash
# Check the database security rules: start a throwaway Supabase Postgres in Docker,
# apply every migration, run supabase/tests/rls_checks.sql, and remove the container.
# Needs Docker running. Usage: npm run test:db
set -euo pipefail
cd "$(dirname "$0")/.."

IMAGE=public.ecr.aws/supabase/postgres:17.11.0.002   # same major version as the live project
NAME=genai-rls-test-$$
trap 'docker rm -f "$NAME" >/dev/null 2>&1 || true' EXIT

docker run -d --name "$NAME" -e POSTGRES_PASSWORD=postgres "$IMAGE" >/dev/null
for _ in $(seq 1 30); do
  docker exec "$NAME" pg_isready -U postgres -h localhost >/dev/null 2>&1 && break
  sleep 2
done
sleep 3  # the image runs its own setup scripts after it starts accepting connections

psql() { docker exec -i "$NAME" psql -U postgres -h localhost -v ON_ERROR_STOP=1 -q -P pager=off "$@"; }
for f in supabase/migrations/*.sql; do psql < "$f" >/dev/null; done

out=$(psql < supabase/tests/rls_checks.sql)
echo "$out"
if grep -q "FAIL" <<<"$out"; then echo "Some checks failed."; exit 1; fi
echo "All checks passed."
