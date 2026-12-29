#!/usr/bin/env bash
# Exercise the production image with a disposable database and no live credentials.
set -euo pipefail
network=$(docker network create "wedding-check-$$")
cleanup() {
  if [[ -n ${web:-} ]]; then
    docker rm -f "$web" >/dev/null
  fi
  if [[ -n ${db:-} ]]; then
    docker rm -fv "$db" >/dev/null
  fi
  docker network rm "$network" >/dev/null
}
trap cleanup EXIT
db=$(docker run -d --network "$network" --network-alias postgres \
  -e POSTGRES_PASSWORD=temporary postgres:18-alpine)
for attempt in {1..30}; do
  if docker exec "$db" pg_isready -h 127.0.0.1 -U postgres >/dev/null; then break; fi
  sleep 1
done
web=$(docker run -d --network "$network" --memory 1g -p 127.0.0.1::8080 \
  -e SPRING_DATASOURCE_URL=jdbc:postgresql://postgres:5432/postgres \
  -e SPRING_DATASOURCE_USERNAME=postgres -e SPRING_DATASOURCE_PASSWORD=temporary \
  -e WEDDING_ADMIN_PASSWORD=image-test-only wedding-register:check)
url="http://$(docker port "$web" 8080/tcp)"
trap 'docker logs --tail 80 "$web"' ERR
curl -fsS --retry 30 --retry-delay 2 --retry-all-errors --max-time 4 "$url/actuator/health" | jq -e '.status == "UP"'
home=$(curl -fsS "$url/")
grep -q 'id="root"' <<< "$home"
if [[ -n ${GITHUB_SHA:-} ]]; then
  test "$(curl -fsS "$url/assets/revision.txt")" = "$GITHUB_SHA"
fi
for route in /admin /rsvp; do
  test "$(curl -fsS "$url$route")" = "$home"
done
for ext in js css; do
  path=$(grep -oE "/assets/[^\"]+\.$ext" <<< "$home" | head -1)
  curl -fsS "$url$path" -o /dev/null
done
curl -fsS "$url/graphql" -H 'Content-Type: application/json' \
  -d '{"query":"{ rsvpDeadline }"}' | jq -e '.data.rsvpDeadline != null'
test "$(curl -sS -o /dev/null -w '%{http_code}' "$url/auth/login" \
  -d 'username=admin&password=image-test-only')" = 204
