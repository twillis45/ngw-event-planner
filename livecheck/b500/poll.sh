#!/bin/bash
# Poll the live build stamp every 60s (max ~90 min) until it starts with bbb86127.
for i in $(seq 1 90); do s=$(curl -s "https://events.noguessworksystems.com/hostv2/?nc=$RANDOM" | grep -oE 'ngw-build" content="[0-9a-f]{8}' | grep -oE '[0-9a-f]{8}$'); echo "$(date -u +%H:%M:%S) $s"; [ "$s" = "bbb86127" ] && exit 0; sleep 60; done; exit 1
