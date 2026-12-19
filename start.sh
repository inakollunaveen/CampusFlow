#!/usr/bin/env bash
set -euo pipefail

# Runtime defaults
export NODE_ENV="${NODE_ENV:-production}"
export PORT="${PORT:-10000}"
export SERVER_PORT="${SERVER_PORT:-8080}"
export CAMPUSFLOW_SPRING_URL="${CAMPUSFLOW_SPRING_URL:-http://127.0.0.1:${SERVER_PORT}}"
export FILE_UPLOAD_DIR="${FILE_UPLOAD_DIR:-/app/uploads}"
export STARTUP_TIMEOUT_SECONDS="${STARTUP_TIMEOUT_SECONDS:-120}"

JAVA_OPTS_STR="${JAVA_OPTS:--XX:+UseContainerSupport -XX:MaxRAMPercentage=55.0 -Djava.security.egd=file:/dev/./urandom}"
read -r -a JAVA_OPTS_ARR <<< "$JAVA_OPTS_STR"

# Ensure upload directory exists (works with or without a mounted persistent disk)
mkdir -p "$FILE_UPLOAD_DIR"

# Fail fast if required production environment variables are missing
missing_vars=()
for var in DB_URL DB_USERNAME DB_PASSWORD JWT_SECRET; do
  if [ -z "${!var:-}" ]; then
    missing_vars+=("$var")
  fi
done

if [ "${#missing_vars[@]}" -gt 0 ]; then
  echo "[start.sh] ERROR: Missing required environment variable(s): ${missing_vars[*]}" >&2
  echo "[start.sh] Configure external MySQL credentials and JWT_SECRET in your Render environment." >&2
  exit 1
fi

if [ "${#JWT_SECRET}" -lt 32 ]; then
  echo "[start.sh] WARNING: JWT_SECRET is shorter than 32 characters. HS256 signing requires at least 256 bits (32+ bytes)." >&2
fi

SPRING_PID=""
NODE_PID=""
SHUTTING_DOWN=0

terminate_pid() {
  local pid="$1"
  local name="$2"
  if [ -n "$pid" ] && kill -0 "$pid" 2>/dev/null; then
    echo "[start.sh] Sending SIGTERM to ${name} (PID ${pid})..."
    kill -TERM "$pid" 2>/dev/null || true
  fi
}

wait_with_timeout() {
  local pid="$1"
  local name="$2"
  local timeout="${3:-15}"
  local elapsed=0
  while [ -n "$pid" ] && kill -0 "$pid" 2>/dev/null && [ "$elapsed" -lt "$timeout" ]; do
    sleep 1
    elapsed=$((elapsed + 1))
  done
  if [ -n "$pid" ] && kill -0 "$pid" 2>/dev/null; then
    echo "[start.sh] ${name} (PID ${pid}) did not stop within ${timeout}s; sending SIGKILL..."
    kill -KILL "$pid" 2>/dev/null || true
  fi
}

cleanup() {
  if [ "$SHUTTING_DOWN" -eq 1 ]; then
    return
  fi
  SHUTTING_DOWN=1
  echo "[start.sh] Shutting down CampusFlow services..."
  terminate_pid "$NODE_PID" "Express"
  terminate_pid "$SPRING_PID" "Spring Boot"
  wait_with_timeout "$NODE_PID" "Express" 10
  wait_with_timeout "$SPRING_PID" "Spring Boot" 15
  echo "[start.sh] Shutdown complete."
}

trap 'cleanup; exit 143' SIGTERM
trap 'cleanup; exit 130' SIGINT
trap 'cleanup; exit 131' SIGQUIT

echo "[start.sh] Starting Spring Boot backend on internal port ${SERVER_PORT}..."
java "${JAVA_OPTS_ARR[@]}" \
  -Dserver.port="${SERVER_PORT}" \
  -jar /app/campusflow-backend.jar &
SPRING_PID=$!

# Wait until Spring Boot is healthy and serving /api/categories
READY_URL="http://127.0.0.1:${SERVER_PORT}/api/categories"
echo "[start.sh] Waiting for Spring Boot readiness at ${READY_URL} (timeout: ${STARTUP_TIMEOUT_SECONDS}s)..."

elapsed=0
while true; do
  if ! kill -0 "$SPRING_PID" 2>/dev/null; then
    wait "$SPRING_PID" || spring_exit=$?
    echo "[start.sh] ERROR: Spring Boot exited unexpectedly during startup (exit code ${spring_exit:-1})." >&2
    exit "${spring_exit:-1}"
  fi

  if node -e "fetch('${READY_URL}').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))" 2>/dev/null; then
    echo "[start.sh] Spring Boot is ready after ${elapsed}s."
    break
  fi

  if [ "$elapsed" -ge "$STARTUP_TIMEOUT_SECONDS" ]; then
    echo "[start.sh] ERROR: Timed out waiting for Spring Boot after ${STARTUP_TIMEOUT_SECONDS}s." >&2
    cleanup
    exit 1
  fi

  sleep 2
  elapsed=$((elapsed + 2))
done

echo "[start.sh] Starting Express frontend/proxy server on port ${PORT} -> ${CAMPUSFLOW_SPRING_URL}..."
node /app/server.mjs &
NODE_PID=$!

# Wait for whichever process exits first; shut down the other and propagate failure
set +e
wait -n "$SPRING_PID" "$NODE_PID"
EXIT_CODE=$?
set -e

if [ "$SHUTTING_DOWN" -eq 0 ]; then
  if ! kill -0 "$SPRING_PID" 2>/dev/null; then
    echo "[start.sh] ERROR: Spring Boot process (PID ${SPRING_PID}) exited with code ${EXIT_CODE}." >&2
  elif ! kill -0 "$NODE_PID" 2>/dev/null; then
    echo "[start.sh] ERROR: Express process (PID ${NODE_PID}) exited with code ${EXIT_CODE}." >&2
  fi
  cleanup
fi

exit "$EXIT_CODE"
