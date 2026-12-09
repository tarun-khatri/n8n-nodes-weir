#!/bin/sh
# Waits until the n8n container has printed "Editor is now accessible via" N times. n8n prints it
# once startup is complete; `docker logs` keeps the lines from before a restart, so pass 2 after
# one restart. /healthz is not enough: it answers while database migrations are still running.
#
# Usage, on the runner: sh .github/n8n-wait-ready.sh 1
set -u
WANT="${1:-1}"
for i in $(seq 1 240); do
	COUNT=$(docker logs n8n 2>&1 | grep -c 'Editor is now accessible via' || true)
	if [ "${COUNT:-0}" -ge "$WANT" ]; then
		echo "n8n ready after about $((i * 2)) s"
		exit 0
	fi
	sleep 2
done
echo "::error::n8n did not finish starting within 8 minutes"
exit 1
