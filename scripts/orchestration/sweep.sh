#!/bin/zsh
# READ-ONLY report. Deletes nothing. usage: sweep.sh
# Lists every folder in the scratchpad with: size, git state, and whether another folder's node_modules link points into it.
# LIVE = process or edit in last 120 min (never delete). SAFE = git worktree, no tracked changes, no commits missing from any remote, nothing links into it.
S=/private/tmp/claude-501/s/510490168880/scratchpad
cd $S || exit 1
links=$(for l in */node_modules */hostv2/node_modules; do [ -L "$l" ] && echo "$(cd $(dirname $l) 2>/dev/null && cd $(readlink $l) 2>/dev/null && pwd)"; done)
printf "%-8s %-7s %-6s %-6s %s\n" SIZE VERDICT MOD UNPUSH FOLDER
for d in */; do d=${d%/}
  kb=$(du -sk "$d" 2>/dev/null | awk '{print $1}')
  if [ ! -e "$d/.git" ]; then v="NOTGIT"; mod=-; unp=-
  else
    mod=$(git -C "$d" status --porcelain 2>/dev/null | grep -vc '^??')
    unp=$(git -C "$d" log --oneline --not --remotes 2>/dev/null | wc -l | tr -d ' ')
    lk=$(echo "$links" | grep -c "^$S/$d/")
    # LIVE = a process mentions the folder, or anything in it (outside node_modules) changed in the last 120 min: a builder may be working there
    live=$(ps -axo command | grep -F "/$d/" | grep -vE "grep|sweep.sh" | wc -l | tr -d ' ')
    [ "$live" = 0 ] && live=$(find "$d" -maxdepth 4 -not -path '*/node_modules*' -not -path '*/.git/*' -mmin -120 2>/dev/null | head -1 | wc -l | tr -d ' ')
    if [ "$live" != 0 ]; then v=LIVE
    elif [ "$mod" = 0 ] && [ "$unp" = 0 ] && [ "$lk" = 0 ] && [ "$d" != "shared-nm" ] && [ "$d" != "verify-money" ]; then v=SAFE
    elif [ "$lk" != 0 ]; then v=LINKED; else v=KEEP; fi
  fi
  printf "%s\t%-7s %-6s %-6s %s\n" "$kb" "$v" "$mod" "$unp" "$d"
done | sort -rn | awk -F'\t' '{printf "%-8s %s\n", sprintf("%.2fGB",$1/1048576), $2}' | tee /tmp/.sweep.$$ | head -60
echo "--- SAFE total: $(grep -E ' SAFE ' /tmp/.sweep.$$ | awk '{gsub("GB","",$1); s+=$1} END {printf "%.1f GB in %d folders", s, NR}')"
rm -f /tmp/.sweep.$$
