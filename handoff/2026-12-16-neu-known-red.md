## 2026-12-16 neu-known-red: the known-red pile is one owned list that can only shrink

Branch `neu-known-red` from `origin/neu-preview` `07f3c7adc`, pushed ff-only to `origin/neu-known-red` (not preview, not main). No app source touched. A builder record: not scored.

**Built.** `hostv2/test/knownRed.json` (271 entries: 157 Playwright, 67 vitest, 47 jest; owner area, cause, first-seen, reproduced or inferred), `hostv2/test/knownRedBaseline.json` (271, never raised), `hostv2/scripts/checkKnownRed.mjs`, `hostv2/test/checkKnownRed.test.mjs` (12), `hostv2/test/knownRedRatchets.test.mjs` (6), `docs/audits/2026-12-16_KNOWN_RED.md` and its INDEX row. Wired 12/17 as `hostv2/scripts/knownRedGate.sh` (vitest only; see the audit doc's merge-gate paragraph); `merge-ship.sh` is on `neu-handoff-12-16` and needs the one line added there.

**Use.** `node hostv2/scripts/checkKnownRed.mjs report.json [more.json]` on any Playwright, vitest or jest JSON report. Exit 1 on a failing test not listed, a listed test that now passes (delete it, then `--lower-baseline`), a list longer than the baseline, or a duplicate id. Entries a report never ran are neither stale nor new.

**Evidence.** One Playwright run of 28 spec files on a clean `neu-preview` build (157 failed of 1455, 35 min, retries 0, `PWSLOTS=1`), vitest twice (same 67 ids), jest once (35 suites, 39 tests, 8 suites fail to run). Red-proof: each of (a), (b), (c) disabled in the checker, the unit test watched failing (3, 2, 1 tests), restored 12 of 12; ratchet baseline off by one watched failing.

**Not verified.** Not a full-suite run: 772 spec files exist, 28 were run, so reds in the other files are unlisted. The first full run through the checker will list them as (a); extend the list once by a reviewed edit. Causes marked "uninvestigated" are symptoms read from the failure message, not confirmed root causes. C01 (Your plan tile locator, 25 entries across 3 specs) is inferred to be one cause, not confirmed. Playwright reds were reproduced once, not twice. WebKit projects not run. 32 entries have first-seen `unknown`.

**Handoff list drift.** Off the old list because they pass now: `theHostChoosesTheInvite`, `theGuestsKitStaysInHostv2:49`, `planListsMatch`, `lightLipIsClear`. On the pile but missing from the old list: `theRegionSaysWhatItAsks:120`, `railSelectedIsClear` 4, `tripCopyLeak` 4, `theCalmHeroCountsWhatIsLate` 14, `everyCtaLandsOnItsFieldWithTheHalo` 29, and 64 more vitest and 47 jest.

**Next.** Ranked causes with checks are in the audit doc: source-text pins 26 (a), Your plan tile locator 25 (a), finished-section handoff 24 (a), parts vs sections 21 (b, owner), stylesheet doctrine 17 (a).
