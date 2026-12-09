#!/bin/sh
# Installs a packed community node the way n8n's own installer does
# (packages/cli/src/modules/community-packages/community-packages.service.ts, downloadPackage):
# extract it into ~/.n8n/nodes/node_modules/<name>, drop dev, peer and optional dependencies from
# its package.json, then run a shallow npm install with scripts off. At startup n8n scans
# ~/.n8n/nodes/node_modules and loads what it finds there.
#
# Usage, inside the n8n container: sh n8n-smoke-install.sh /pkg/n8n-nodes-weir-0.1.0.tgz
set -eu

TGZ="$1"
DIR="$HOME/.n8n/nodes/node_modules/n8n-nodes-weir"

mkdir -p "$DIR"
tar -xzf "$TGZ" -C "$DIR" --strip-components=1

node -e '
const fs = require("fs");
const file = process.argv[1];
const { devDependencies, peerDependencies, optionalDependencies, ...rest } = JSON.parse(fs.readFileSync(file, "utf8"));
fs.writeFileSync(file, JSON.stringify(rest, null, 2));
' "$DIR/package.json"

cd "$DIR"
npm install --audit=false --fund=false --bin-links=false --install-strategy=shallow --ignore-scripts=true --package-lock=false

ls "$DIR" "$DIR/dist/nodes"
