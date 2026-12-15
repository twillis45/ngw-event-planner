#!/bin/zsh
# usage: run4.sh <logfile> <env assignments...> -- <command...>   (retries while another agent's server holds the slot's ports)
LOG=$1; shift
cd /private/tmp/claude-501/s/510490168880/scratchpad/deadends-r4/hostv2 || exit 2
envs=(); while [ "$1" != "--" ]; do envs+=("$1"); shift; done; shift
for i in $(seq 1 40); do
  env "${envs[@]}" PWSLOTS=3 PWWORKERS=2 ./scripts/pwslot.sh "$@" > "$LOG" 2>&1
  if grep -q "not starting" "$LOG" && ! grep -qE "passed|failed" "$LOG"; then sleep 25; continue; fi
  break
done
echo "RUN4 DONE" >> "$LOG"
