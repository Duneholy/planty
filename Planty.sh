#!/bin/sh
set -eu
cd "$(dirname "$0")"
export HOST="${HOST:-127.0.0.1}"
export OPEN_BROWSER="${OPEN_BROWSER:-1}"

if [ -x ./runtime/node/node ]; then
  exec ./runtime/node/node server.js
fi
exec node server.js
