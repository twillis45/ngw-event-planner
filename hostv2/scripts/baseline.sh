#!/bin/sh
# Cached clean-preview baseline: which tests ALREADY fail on origin/neu-preview, per commit SHA and spec list.
# Everything lives in baseline.mjs (node, no dependencies); see e2e/README-parallel.md.
#   baseline.sh run <spec files...> [--sha <sha>] [--project desktop,mobile]
#   baseline.sh compare <results.json> [--sha <sha>] [--allow-stale]
exec node "$(dirname "$0")/baseline.mjs" "$@"
