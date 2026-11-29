# Pre-merge checks and the generic section check

## `livecheck/premerge.sh <ref> [full|quick|section:<regex>,...]`
Builds a branch, `pull/<N>/merge` (preferred: the PR merged into today's main, i.e. what will ship), `pull/<N>/head` or commit the way the Pages deploy does (hostv2 + hostv4, signed-out profile:
public API for reads, no auth keys), serves it on 127.0.0.1 at the production paths, and runs the live-check probes
against it via `BASE`. Results land in `livecheck/premerge/<label>/`. Same safety as live runs: every write aborted,
share/clipboard/open/sms stubbed, nothing signed in. Dependencies are reinstalled only when a lockfile changes.
- `quick`: v2kit, sheets-esc, kit-floors.
- `full`: everything in the live full pass, plus invite-332 on both apps.
- `section:Venue,Money`: the generic section check on both apps for each named section.

All probes read `BASE` (default: the live site), so live runs are unchanged.

## `livecheck/section-check.cjs` — any section, day one
`SECTION=<regex> [SHELL_APP=hostv4] [SIZES=390,834,1194,1440] [SCHEMES=dark,light] [MAXOPEN=8] [EXTRA_QS=...] [EVENT_JSON=file] node livecheck/section-check.cjs <out>`
Per size and scheme: page floors (unnamed controls, targets under 44px, text under 12px, AA contrast, sideways scroll).
Then it opens up to MAXOPEN controls that produce a new sheet, skipping anything that sends, removes, signs in or pays.
For each sheet: floors, focus moves in, Tab stays in, Escape closes only the sheet, Back closes only the sheet.
"Section stays" means the section's own container (tagged when it opened) is still on screen.
Known noise: a row that opens another section (e.g. Guests → "Who sits where") reports as a sheet that won't close.

## First run: main @ 2732b601 (#339 + #332, before deploy)
Escape/Back on kit sheets: hostv2 went from 20 failing rows live to 2. Both are the guest at 1194, where a guest opens
in the side panel, not a sheet (probe limitation). hostv4 stays at 20; #339 changes HostShellV2 only.

## Press everything (owner, 11/29)
section-check now presses every control, including send, remove, sign in and pay. It skips only controls that close or
leave the section (`SKIP` env to change that). Inside each sheet it presses up to 4 risky actions too. Safety is at the
network: every write and sms:/mailto:/tel: is aborted, and each press records what it tried (`tried`), page errors and
any status line. A real send needs the owner to name the run, and then only to the owner's guest test aliases (set at run time).

## #340 (pull/340/head @ aad55dda)
Import duplicate fixed: an existing guest with no email plus an imported row with name and email now gives 1 row
(email merged in) instead of 2, at 390/1194/1440, matching the preview's "1 already on your list". list-tags is the same
as live. import-esc differs only because the PR branched from ee34f6d9, before #339; use pull/N/merge next time.
