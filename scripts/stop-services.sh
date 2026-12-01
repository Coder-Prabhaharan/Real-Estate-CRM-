#!/usr/bin/env bash
set -uo pipefail
echo "Stopping local EstateHub CRM services..."
for port in 8080 5173 5174; do
  if command -v lsof >/dev/null 2>&1; then
    pids="$(lsof -ti tcp:$port || true)"
  else
    pids="$(netstat -ano 2>/dev/null | awk -v p=":$port " '$0 ~ p && /LISTENING/ {print $NF}' | sort -u)"
  fi
  for pid in $pids; do
    echo "Stopping process $pid on port $port"
    kill -9 "$pid" 2>/dev/null || taskkill //PID "$pid" //F >/dev/null 2>&1 || true
  done
done
echo "Done."
