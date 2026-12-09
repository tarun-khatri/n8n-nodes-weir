#!/bin/sh
# Waits until n8n serves its node list as JSON. /healthz already answers while database migrations
# are still running (and /types/nodes.json then returns "n8n is starting up. Please wait"), so it is
# not enough. Restarting n8n before this passes interrupts the migrations.
set -u
PROBE="${RUNNER_TEMP:-/tmp}/n8n-nodes-probe.json"
for i in $(seq 1 240); do
	if curl -sf http://localhost:5678/types/nodes.json -o "$PROBE" 2>/dev/null &&
		jq -e 'type == "array" or type == "object"' "$PROBE" >/dev/null 2>&1; then
		echo "n8n ready after about $((i * 2)) s"
		exit 0
	fi
	sleep 2
done
echo "::error::n8n was not ready after 8 minutes"
exit 1
