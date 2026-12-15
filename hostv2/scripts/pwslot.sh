#!/bin/zsh
# Several Playwright runs at once on one machine, FIRST COME FIRST SERVED, each in its own slot.
# usage: pwslot.sh <command...>      e.g. pwslot.sh npx playwright test e2e/x.spec.mjs --retries=0
#   PWSLOTS=3     number of slots (default 3)
#   PWWORKERS=n   workers per run (exported as PW_WORKERS; playwright.config.mjs honors it; unset = config default)
#   PWSLOT_DIR    shared state dir (default /tmp/pwslot-$USER; every agent on the machine must use the same one)
#   PWSLOT_LEGACY_LOCK  path of pwlock.sh; slot 0 runs inside it so it cannot overlap anyone still using the old
#                       global lock on the default ports (empty or missing = no legacy lock)
# Slot k exports every port as default + 100*k, all together (slot 0 = today's numbers):
#   PW_BASE_PORT 5233  PW_SYNCTEST_PORT 5244  PW_GOLD07_PORT 5255
#   PW_PASSGATE_PORT 5266  PW_RSVPSYNC_PORT 5277  PW_PASSSIGNIN_PORT 5288
# Never set these by hand: one moved without the others gives ERR_CONNECTION_REFUSED on every test.
# Free slots are taken in the order 1..N-1, then 0 last, because slot 0 shares the default ports and the legacy lock.
# Tickets: one per waiter, oldest live ticket goes first, dead waiters are dropped (the pwlock.sh pattern).
zmodload zsh/datetime
N=${PWSLOTS:-3}
D=${PWSLOT_DIR:-/tmp/pwslot-${USER:-u}}
LEGACY=${PWSLOT_LEGACY_LOCK-/private/tmp/claude-501/s/510490168880/scratchpad/pwlock.sh}
Q=$D/queue
mkdir -p "$Q" "$D/slots"
# BUILD GATE (12/15/2026): a command line containing `e2e:build` or `vite build` is a BUILD, not a test run.
# 26 builds at once took the machine to load 297, so only ONE build runs machine-wide: oldest ticket first,
# lock = mkdir $D/build (pid inside), a dead holder or one older than 60 min is dropped. A build takes no
# slot and no ports. Tests are untouched. usage: pwslot.sh npm run e2e:build
case "$*" in
  *e2e:build*|*"vite build"*)
    BQ=$D/buildq; BL=$D/build; mkdir -p "$BQ"
    BT="$BQ/${EPOCHREALTIME/./}-$$"; print -r -- $$ > "$BT"
    bgot=""; bwaited=0
    bcleanup() { rm -f "$BT"; [ -n "$bgot" ] && [ "$(cat "$BL/pid" 2>/dev/null)" = "$$" ] && rm -rf "$BL"; }
    trap bcleanup EXIT INT TERM HUP
    while [ -z "$bgot" ]; do
      for f in "$BQ"/*(N); do p=$(cat "$f" 2>/dev/null); [ -n "$p" ] && ! kill -0 "$p" 2>/dev/null && rm -f "$f"; done
      bfirst=$(ls "$BQ" 2>/dev/null | sort | head -1)
      if [ "$BQ/$bfirst" = "$BT" ]; then
        if mkdir "$BL" 2>/dev/null; then print -r -- $$ > "$BL/pid"; bgot=1; break; fi
        bh=$(cat "$BL/pid" 2>/dev/null)
        if [ -n "$bh" ] && ! kill -0 "$bh" 2>/dev/null; then rm -rf "$BL"; continue; fi
        [ -n "$(find "$BL" -maxdepth 0 -mmin +60 2>/dev/null)" ] && { rm -rf "$BL"; continue; }
      fi
      sleep ${PWBUILD_POLL:-2}; bwaited=$((bwaited+${PWBUILD_POLL:-2}))
      [ $((bwaited % 60)) -eq 0 ] && echo "[pwslot] build gate: another build is running, waiting (${bwaited}s)" >&2
    done
    rm -f "$BT"
    [ $bwaited -gt 0 ] && echo "[pwslot] build gate: waited ${bwaited}s" >&2
    "$@"; exit $?
    ;;
esac
T="$Q/${EPOCHREALTIME/./}-$$"
print -r -- $$ > "$T"
K=""
cleanup() { rm -f "$T"; [ -n "$K" ] && [ "$(cat "$D/slots/$K/pid" 2>/dev/null)" = "$$" ] && rm -rf "$D/slots/$K"; }
trap cleanup EXIT INT TERM HUP
# true when every port of slot $1 is unused by any process (an agent who remapped ports by hand can sit on one)
slot_ports_free() {
  local o=$((100*$1)) b
  for b in 5233 5244 5255 5266 5277 5288; do nc -z 127.0.0.1 $((b+o)) 2>/dev/null && return 1; done
  return 0
}
waited=0
while [ -z "$K" ]; do
  for f in "$Q"/*(N); do p=$(cat "$f" 2>/dev/null); [ -n "$p" ] && ! kill -0 "$p" 2>/dev/null && rm -f "$f"; done
  first=$(ls "$Q" 2>/dev/null | sort | head -1)
  if [ "$Q/$first" = "$T" ]; then
    for k in $(seq 1 $((N-1)) 2>/dev/null) 0; do
      s=$D/slots/$k
      if mkdir "$s" 2>/dev/null; then
        # slot 0 is checked later, inside the legacy lock, once the previous holder of the default ports is done
        if [ "$k" = 0 ] || slot_ports_free $k; then K=$k; break; fi
        rm -rf "$s"; continue
      fi
      holder=$(cat "$s/pid" 2>/dev/null)
      if [ -n "$holder" ] && ! kill -0 "$holder" 2>/dev/null; then rm -rf "$s"; fi
      if [ -n "$(find "$s" -maxdepth 0 -mmin +180 2>/dev/null)" ]; then rm -rf "$s"; fi
    done
  fi
  [ -n "$K" ] && break
  sleep 2; waited=$((waited+2))
  [ $((waited % 120)) -eq 0 ] && echo "[pwslot] still waiting for a free slot (${waited}s)" >&2
done
print -r -- $$ > "$D/slots/$K/pid"
rm -f "$T"
[ $waited -gt 0 ] && echo "[pwslot] waited ${waited}s for a slot" >&2
off=$((100*K))
export PW_BASE_PORT=$((5233+off)) PW_SYNCTEST_PORT=$((5244+off)) PW_GOLD07_PORT=$((5255+off))
export PW_PASSGATE_PORT=$((5266+off)) PW_RSVPSYNC_PORT=$((5277+off)) PW_PASSSIGNIN_PORT=$((5288+off))
[ -n "$PWWORKERS" ] && export PW_WORKERS=$PWWORKERS
# a port already in use by something else would show up as a product failure: say so, and do not start.
# For slot 0 this runs INSIDE the legacy lock, after the previous holder of the default ports has finished.
CHECK='for v in PW_BASE_PORT PW_SYNCTEST_PORT PW_GOLD07_PORT PW_PASSGATE_PORT PW_RSVPSYNC_PORT PW_PASSSIGNIN_PORT; do
  port=${(P)v}
  if nc -z 127.0.0.1 "$port" 2>/dev/null; then echo "[pwslot] port $port ($v) is already in use by another process; not starting" >&2; exit 98; fi
done
exec "$@"'
echo "[pwslot] slot $K ports: base=$PW_BASE_PORT synctest=$PW_SYNCTEST_PORT gold07=$PW_GOLD07_PORT passgate=$PW_PASSGATE_PORT rsvpsync=$PW_RSVPSYNC_PORT passsignin=$PW_PASSSIGNIN_PORT workers=${PW_WORKERS:-default}" >&2
if [ "$K" = 0 ] && [ -n "$LEGACY" ] && [ -x "$LEGACY" ]; then "$LEGACY" zsh -c "$CHECK" pwslot "$@"; else zsh -c "$CHECK" pwslot "$@"; fi
