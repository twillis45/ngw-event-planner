## December 15, 2026 (overnight): where the 12/13 to 12/15 session stands, what is live, what is in flight, and the traps (session entry; no branch of its own, docs only)

Written from the session that ran the flights, money, calendars, Pass, lodging, dead-end, hero-honesty and backup work. Read this first, then the
per-branch entries in this folder. Everything below was checked against git and the live site on 12/15/2026 at about 3 AM EST unless marked "not verified".

### Live now
- **Preview (`origin/neu-preview`) is at `a4fa372ad`**, deployed to https://events.noguessworksystems.com/hostv2-next/?neu=1 by GitHub Actions
  (about 4 minutes; the run for this head finished green and every hashed lazy script it references returned 200).
- **Production (`main`) has none of this.** `main` is about 608 commits behind preview. Render deploys from `main`.
- **What shipped 12/14 to 12/15, newest first:**
  - `a4fa372ad` light-theme lit key lip: the lip is the accent at .85 in light (was .4), one `lit.lip` token. Lip contrast on the key face about 1.35 to about 1.9:1.
    Dark identical. Spec `lightLipIsClear`. The amber is untouched.
  - Backup cap `ebeb32fc0` to `d4cd44ba4`: at most 5 localStorage backups and 1.5M characters, one per 60 s, a one-time prune (`pruneBackupExcess`,
    flag `ngw-hostv2-backupcap-v1`); imports, restores and in-event deletes always take their own copy; burst copies are thinned; migration reports
    only real removals. 19 tests in `src/lib/__tests__/backupCap.test.js`. Reviewed independently (see `docs/audits/2026-12-14_BACKUP_CAP_REVIEW.md` on
    branch `neu-backup-cap-review`): the first version lost data in four ways, all fixed.
  - Parallel-safe Playwright `13c374cb9` to `a705b109b`: `playwright.config.mjs` reads every `PW_*_PORT` variable (defaults unchanged, byte-identical config),
    `hostv2/scripts/pwslot.sh`, guard test `e2ePortsComeFromTheEnvironment`.
  - Earlier, still live: flights route line with every leg in time order (`0f7849681`), the guest invite date fix, money graph on the phone, flights first screen,
    the 3px selected rail bar, Pass copy fixes.

### In flight (all on branches, none merged; each must be independently scored, then batch-tested by NAMES against live, then fast-forward pushed)
| Branch | State |
|---|---|
| `neu-lodging-fixes` | L1 to L11 plus L12a (guest invite leak) and L12b (Bookings contradiction) built and pushed by the builder. An independent scorer was running. NOT built: L12c phone hero row under the tab bar (row y 1158, tab bar from y 776), L12d destination toggle after creation, L12e "Maui" on a Couples Trip. |
| `neu-dead-controls` (`c4297b960`) | D1 vendor Done/status pill, D2 Day rows, D3 finished checklist rows, D4 dialog focus/Escape/calendar Done from 1024 px, D5 shared disabled-reason pattern (11 of 26; no red-proof), D6 stale layer after iPad rotation. Independent scorer was running. |
| `neu-hero-truth` | Builder still working (unpushed, about 2 commits at last look): rail/Today's-session say "nothing due" over a late row (R2), calm entry says "Everything else can wait." over a late row, owner ruled DROP the line (R1), sideways phone leaves the primary action below the fold (R3). Audit: `neu-hero-honesty-audit` (`bf14cc534`): 18 of 96 hero states contradict. |
| `neu-light-lights` | Amber (A3 `#CD9041`, no ring) scored 6.5, NOT accepted; parked. The lip was split out and shipped. Owner decision pending: the first-glance test page (agent building it) compares V1 live amber, V2 `#CD9041` no ring, V3 `#DDAE77` with the ring. |
| `neu-dead-ends-audit` (`fec7f73c2`) | Round 2 done: 58 of 110 inventoried screens reached, 2,509 of 2,628 doors opened, no hard dead end on reached screens. 52 screens unreached; controls recorded not pressed; "See what's below" never reached. |
| `neu-lodging-audit`, `neu-lodging-audit-r2` (`7ad824686`) | Audits (docs, scripts, screenshots only). |
| `neu-light-accent-measure`, `neu-light-lights-score` | Measurement and score docs. |

### Owner rulings in force (do not re-litigate)
- **Bar this go-round (12/13 only): 8/10.** A score of 8.0 or more ships; the gap to 10+ is recorded, not chased. Safety, correctness, dead controls and false claims are still fixed.
- **Lodging, 12/14:** ask "Is anyone traveling in?" once for bachelor, bachelorette and reunion (skip if a city was typed); per-person cost is typed only (share, deposit, pay-by date), nothing collected or charged in the app, a plain line points to the host's own payment app; occasion note typed plus a copyable request labeled "not guaranteed"; NO licensed lodging lookup; co-host sync waits for real groups.
- **Flights:** a licensed Duffel fare lookup is in scope, TEST mode until the cost question is answered; no Google scraping; nothing purchased in the app. The Duffel token lives ONLY in Render's env as `DUFFEL_API_KEY`; it is not in any file or memory.
- **Return leg:** every leg in time order, departure left, arrival right, planes point right, "+1" after the arrival time.
- **Hero must be honest with the rest of the screen; no dead ends** (owner, 12/14).
- **Selected rail state:** a 3px left bar, no tint. **Light accent `#4DA3FF` in both themes** is the owner's own 12/11 ruling.
- Pass: do not pause sales; leave the $49 price test off. Load-failure screen is parked (listed, not ranked).

### Open owner items
- **Amber (light):** pick 1 keep live, 2 `#CD9041` no ring (undoes the 12/9 "ringed dot" pick), 3 lighter `#DDAE77` with the ring. A first-glance test page was being built so the choice rests on a tap test, not a crop. A scripted check of the page and a private artifact link are the deliverable; not verified at time of writing.
- **D4:** the calendar sheet now has a Done key from 1024 px up, overriding the canvas's deliberate hide, because a touch screen has no Escape. Confirm or revert.
- **60 s backup spacing:** kept as is; revisit if the owner wants a shorter gap.
- Older recommendations the owner's "all yes" arguably covered but that were NOT rebuilt: S2 halo, S3 iPad doors, S6 plus P14, "See what's below" spec, phone chips after a fare pick. The hero-truth builder includes the sideways phone (T2).

### Traps (each cost hours)
- **Do NOT remap Playwright ports by hand.** The old config hardcoded 5233/5244/5255/5266/5277/5288 while specs read `PW_*_PORT` env vars, so a hand remap gives `ERR_CONNECTION_REFUSED`, which looks like a product failure. Worse, a stray hardcoded port can silently test ANOTHER agent's build and PASS. The fixed config is on preview. Use the slot runner: from `<your worktree>/hostv2`, after `AUTH_BYPASS=false npm run e2e:build` in that same worktree: `PWSLOTS=3 PWWORKERS=2 hostv2/scripts/pwslot.sh npx playwright test <explicit spec paths> --project=desktop --project=mobile --retries=0`. One worktree per concurrent run. Measured: 3 concurrent copies finish about 1.3 to 1.7 times faster than serial, not 3 times; 4 workers per slot was flaky at load 17 to 30.
- **Specs fail with "No tests found" if the spec list is one zsh variable.** Pass explicit paths. A run with no summary line, "No tests found" or "already used" did not run.
- **Compare failing NAMES, not counts.** Known failing on live (not new): `noSmallCapitalsOnTheBoard:72`, `typeParity` x5 desktop, `neuOpensAndAnswer` GA10 (tap target 43.99999 vs 44), `moneyHasOneOwner:90`, `theStoreHeaderAndTheCart:157`, `theDepthLookIsAccessible:21` (light focus ring), `theDesktopNextStep:221`, `theNavigationPackage`, `theSweepHoldsTheShell:128`, `theNewShellKeepsEveryFeature:191`, `everySheetKeepsTheCohesionRules:160` (mobile), `theHostChoosesTheInvite` empty-message/replace-line variants, and the two OWNER ITEM lines in `everyCtaLandsOnItsFieldWithTheHalo`. **Added this stretch:** `nothingIsUnreadableInLight` "every word on the plan clears AA" (light, desktop and phone; 1.01:1 on "Open where everyone stays"), and `nothingIsLostToTheAccountRefresh` "Put this back..." and "import with Replace matching events..." (desktop; confirmed identical on preview and on the backup-cap branch). **Reported by a builder, NOT yet confirmed on a clean preview:** `aFinishedSectionGoesToTheNext` x5, `everyPartSaysWhy` x2, `groupMoneyA` "RK4 rain on the day" (mobile), `venueSourceProof` on `TripBookings.jsx`. The dead-controls scorer was asked to confirm these.
- **Agents end their turn on "waiting" notes while a run is queued.** Check `ListAgents` and the filesystem before saying anything is waiting; resume with a message that says to poll in the foreground and not end the turn.
- **The shared test lock `pwlock.sh` is now first-come-first-served** (ticket files in the scratchpad `.pwq`; breaks only if the holder pid is dead or after 180 minutes). The machine has 14 cores and was oversubscribed at load 19 to 42 when many agents ran; keep concurrent runs low.
- **Chunk-scan script:** in zsh `for f in $refs` does not split on newlines; use `while read -r f`. Only hashed names (`name-xxxxxxxx.js`) are lazy chunks; `react.production.js`, `Qu.js` and a `theme.js` comment are strings in the bundle and 404 as files. `sw.js` is at the app root.
- **Never fold a branch's review into the builder:** the builder never scores its own work; scorers and reviewers are separate agents with their own worktrees. Worktrees under the scratchpad must not have "build" in the path (Jest skips `/build/`).
- Use `git merge-base --is-ancestor origin/neu-preview HEAD` before every push and push `HEAD:refs/heads/neu-preview` fast-forward only. Stage by name; never bare `git stash`.

### Signed-in Chrome pass (12/14, read-only, owner's own session; nothing changed)
- The owner's browser had localStorage at about 9.9 MB (UTF-16 bytes), 20 backup keys at about 7.8 MB, near the commonly cited 5M-character limit (limit not verified); this drove the backup cap. After the cap deploys, the one-time prune should cut it to about 3 backups on first load; not yet re-checked in that browser.
- The Cancun couples trip (32 days out) loaded signed in; "The date is close" was correct and the rail, hero and calendar agreed. Lodging itself was not opened (the fixes are not live). The demo bar has "Seed / reset" and "Remove": do not press them.
- Do not read or print any `sb-...-auth-token` value.

### Where things are
- **Tracker sheet** (Claude Docs): https://claude.ai/artifact/8tbJDDs4eWwk8f8xf65T4f (slug `3fe409fc-37ee-492d-b67b-f5d68dbc5f6c`, Tracker tab revision 28 at last write). Its Scores and Live-now tabs are STALE; only the Tracker rows were kept current, and not for the 12/14 to 12/15 work.
- **Audits** (each branch above carries its doc and an `INDEX.md` row): hero honesty, dead ends rounds 1 and 2, lodging audit rounds 1 and 2, light accent measurement, light lights and its score, backup cap and its review, parallel Playwright.
- **Screenshots** live in each worktree's `hostv2/review-artifacts/<job>/` under the session scratchpad; only committed images survive a cleanup. The scratchpad is session-specific and may be cleared.
- **Not done and not started:** Duffel daily search cap (backend), Choose-view route lines, the Keep bar (F36), F38 (1024x768 overlap), N3, quota coverage for the clients/profile/vendors writers, money desktop/iPad parity, a phone route line, post-deploy empty-file automation (I3), the board-vs-built side-by-side as a written standing rule, and updating the tracker Scores and Live-now tabs.
- **Coverage limits shared by every audit:** no signed-in host on a local build, no real iPad or phone, no screen readers, Chromium only. Cloud-session agents were tried once and it did not run remotely (it ran on the owner's Mac), so cloud speedup is unverified; Remote Control was off.
