#!/data/data/com.termux/files/usr/bin/bash
set -e
cd "$(dirname "$0")"
if [ -z "${NOVYRA_ADMIN_PASSWORD:-}" ]; then
  printf 'Create your private NOVYRA admin password (12+ characters): '
  stty -echo 2>/dev/null || true
  IFS= read -r NOVYRA_ADMIN_PASSWORD
  stty echo 2>/dev/null || true
  printf '\n'
  if [ "${#NOVYRA_ADMIN_PASSWORD}" -lt 12 ]; then
    echo 'Password must be at least 12 characters.'
    exit 1
  fi
  export NOVYRA_ADMIN_PASSWORD
fi
exec node server.js
