# HOSTV4 RETIRED 12/4/2026 (owner): hostv4 steps are skipped; only hostv2 runs.
cd /home/user/ngw-event-planner; S8=${1:?sha8}; S7=${S8:0:7}; O=livecheck/$S8; mkdir -p "$O"
export NODE_OPTIONS="--require /home/user/ngw-event-planner/livecheck/oldpath-shim.cjs"
run(){ n=$1; shift; case "$n $*" in *hostv4*|*v4\ *|*[-]v4) echo "$n skipped (hostv4 retired)" >> "$O/_run-all.log"; return;; esac; grep -q "^$n exit" "$O/_run-all.log" 2>/dev/null && return; "$@" > "$O/_$n.log" 2>&1; echo "$n exit=$?" >> "$O/_run-all.log"; }
run run env EXTRA_QS='&guests=old' node livecheck/run.cjs; run hostv4 node livecheck/hostv4.cjs "$O/hostv4"; run gk node livecheck/guests-kit-44ae.cjs "$O/guests-kit"; run gs node livecheck/guest-sheet-fe7b.cjs "$O/guest-sheet"
run ge node livecheck/hostv4-guests-e.cjs "$O/hostv4-guests-e"; run swipe node livecheck/hostv4-swipe.cjs "$O/hostv4-swipe"; run batch node livecheck/hostv4-batch-278.cjs "$O/hostv4-batch"; run reach node livecheck/hostv4-reach-289.cjs "$O/reach"
run tags node livecheck/list-tags-d41e.cjs "$O/list-tags"; run replies node livecheck/replies-3d03.cjs "$O/replies"; run v2kit node livecheck/v2kit-f3b6.cjs "$O/v2kit"; run signedout node livecheck/signedout-kit-f3b6.cjs "$O/signedout"
run imp node livecheck/import-esc-1d8a.cjs "$O/import-esc"; run header node livecheck/header-44ae.cjs "$O/header"; run l2 node livecheck/list2-27e9.cjs "$O/list2"; run if node livecheck/import-flow-0068.cjs "$O/import-flow"
run esc node livecheck/sheets-esc-0068.cjs "$O/sheets-esc"; run floors node livecheck/kit-floors-0068.cjs "$O/kit-floors"; run keys node livecheck/kit-keys-0068.cjs "$O/kit-keys"; run inv2 node livecheck/invite-332.cjs "$O/invite-v2"; run inv4 env SHELL_APP=hostv4 node livecheck/invite-332.cjs "$O/invite-v4"
for sh in hostv2; do run "couples-$sh" env SHELL_APP=$sh node livecheck/couples-343.cjs "$O/couples-$sh"; run "lock-$sh" env SHELL_APP=$sh node livecheck/lock-341.cjs "$O/lock-$sh"; run "sc-$sh" env SECTION=Guests SHELL_APP=$sh SIZES=390,1194 MAXOPEN=6 node livecheck/section-check.cjs "$O/sc-$sh"; done
for sh in hostv2; do run "pane-$sh" env SHELL_APP=$sh node livecheck/pane-346.cjs "$O/pane-$sh"; done; for sh in hostv2; do run "wf-$sh" env SECTION=Guests SHELL_APP=$sh node livecheck/workflow-check.cjs "$O/wf-$sh"; done
for sh in hostv2; do run "rulings-$sh" env SHELL_APP=$sh node livecheck/rulings-344.cjs "$O/rulings-$sh"; done
run wn env TZ=America/New_York WANT_HEAD="${WN_HEAD:-(read)}" node livecheck/whatsnew-338.cjs "$O/whatsnew"; for sh in hostv2; do run "old-$sh" env SECTION=Guests SHELL_APP=$sh EXTRA_QS="&guests=old" SIZES=390,1194 MAXOPEN=6 node livecheck/section-check.cjs "$O/old-$sh"; done
run leavekit node livecheck/leave-kit-338.cjs "$O/leave-kit"; run pg node livecheck/perguest-347.cjs "$O/perguest"; run fr node livecheck/friends-345.cjs "$O/friends"
for sh in hostv2; do run "cal-sc-$sh" env SECTION=Calendar SHELL_APP=$sh SIZES=390,1194 MAXOPEN=6 node livecheck/section-check.cjs "$O/cal-sc-$sh"; run "cal-wf-$sh" env SECTION=Calendar SHELL_APP=$sh node livecheck/workflow-check.cjs "$O/cal-wf-$sh"; done
run swipe360 env SHELLS=hostv2 node livecheck/swipe-360.cjs "$O/swipe360"
run e2e node livecheck/guests-e2e.cjs "$O/guests-e2e"
[ -d livecheck/$S7 ] && { cp -r livecheck/$S7/* "$O/"; rm -rf livecheck/$S7; }
run calics node livecheck/calics-353.cjs "$O/calics"
run calback node livecheck/calback-358.cjs "$O/calback"
run parts node livecheck/parts-367.cjs "$O/parts"
run e2e4 env SHELL_APP=hostv4 node livecheck/guests-e2e.cjs "$O/guests-e2e-v4"
run risks403 env TZ=America/New_York node livecheck/risks-403.cjs "$O/risks403"
run send401 node livecheck/send-401.cjs "$O/send401"
echo ALLDONE >> "$O/_run-all.log"
