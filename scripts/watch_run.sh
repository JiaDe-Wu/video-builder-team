#!/usr/bin/env bash
# Log every lane/test/run change of the active run until it ends (or $2 minutes pass).  scripts/watch_run.sh <log> [minutes]
set -u
LOG="${1:?log path}"; MIN="${2:-60}"; K="$(cd "$(dirname "$0")" && pwd)/kcapi.sh"; last=""
end=$(( $(date +%s) + MIN*60 ))
while [ "$(date +%s)" -lt "$end" ]; do
  snap=$("$K" GET /api/apps/video-builder-team/board 2>/dev/null | /usr/bin/python3 "$(dirname "$0")/watch_run.py")
  if [ "$snap" != "$last" ]; then echo "$(date +%H:%M:%S) $snap" >> "$LOG"; last="$snap"; fi
  case "$snap" in done*|failed*|stopped*) echo "$(date +%H:%M:%S) RUN ENDED" >> "$LOG"; exit 0;; esac
  sleep 15
done
echo "$(date +%H:%M:%S) WATCH TIMEOUT" >> "$LOG"
