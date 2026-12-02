# #439 live check (batch 4): v2026.12.02.7 / f9fcb11f

Live at 8:07 AM EST (build stamp). The watcher saw it at 8:09. Before checking, I confirmed the stamp and the version line "Version 2026.12.02.7 (f9fcb11)"; the tag v2026.12.02.7 = f9fcb11f. Checked 8:10–8:30 AM EST. Signed out, every non-GET aborted, share, clipboard and window.open stubbed, TZ America/New_York, made-up `E2E_TEST_` plans. Probe: `livecheck/batch-439.cjs`. Before: `4f3a3831/batch439-before.log` (0/27 on .6). After: `f9fcb11f/batch439.log`, plus `batch439-safety2.log` for the corrected safety rule.

**Result: 27/27** (safety 12/12 after the probe fix, solid ink 4/4, Make it yours 9/9, sentence case 2/2). The invite preview fade was checked separately. No page errors, and nothing was sent apart from Sentry and Cloudflare.

| Check | Before (.6) | After (.7) |
|---|---|---|
| Safety (#436): Thanksgiving Hosting, What could go wrong, 390/1194/1440/1920 × default, `?parts=new`, `?shell=new&parts=new` | The undercooked bird sat under "Worth planning now" and the dietary need under "Keep an eye on it" | **12/12.** The frozen turkey, the undercooked bird and the dietary need all read "Safety — plan this first", in both layouts |
| Solid-ink invitation (#427): guest page on cloud-clay and midnight-gold:4, 390 and 1194 | Sheen (118°) drawn, `multiply` grain, no isolation. Paper spread 5–9 L*. Light title ink varied 22 L* left to right at 390 | **4/4.** Title one ink (Δ 0 L*), no text-clip gradient, the sheet isolates, the layers sit under the copy (z −1, normal blend), no sheen. Paper spread 2.3–2.7 L*, top-left lift 0.6–1.7 |
| Preview fade (#427) | — | Make it yours → All five → Invite page message: the `[data-invite-preview]` frame has no mask and no fading gradient at 390 or 1194. The screenshot ends cleanly at "WHERE" |
| Make it yours (#429): 390/1194/1440 × `?parts=new`, `?shell=new&parts=new`, no flag | It opened the old sheet ("really protecting"), even with the flag | **9/9.** With the flag it opens a part page headed "What matters most about this one?" and asks "Who is it for?". More → All five on one page opens the "Make it yours" sheet, and the **Invite page message (photo) row is there**. Without the flag, the old sheet asks "What matters most about this one?" and its Invite page message row opens "Invite page". "really protecting" appears nowhere |
| Sentence case (#432): "Liquor for the bar" amount note | "WHAT THIS NUMBER IS: … LIMITATION: …" | **2/2.** "What this number is: … Limitation: …" |

## Notes
- **Safety probe fix.** On the wide part pages, each risk row prints its label *after* its title. My first rule read the label *before* it, which gave 6 false misses. With the label read after the title (falling back to the heading above in the grouped layout), it's 12/12. I can't rerun the .6 baseline under the fixed rule because .6 is no longer served. The grouped 390 layout on .6 already showed the undercooked bird and the dietary need outside Safety, so the before state stands.
- **Beer note still in capitals** ("WHAT THIS NUMBER IS", "LIMITATION", "THREE-hour"). The parent has this queued for later.
- **For the record:** the invitation keeps its printed small-caps labels ("AN INVITATION", "WHEN", "WHERE"). That's the invite design, not shell copy.

## What's new
- The top entry is "Safety first, solid-ink invitations, and plain-spoken tips", Dec 2, 2026 · 8:07 AM EST, `through` v2026.12.02.7. There are 44 entries. The .6, .5, .4 and .3 times are unchanged (7:28, 6:38, 5:27, 4:16).
- Bullet 3, from the live bundle: 'Make it yours opens with "What matters most about this one?", and checklist steps, **The Day's schedule** and What could go wrong read in sentence case, like "do not wash mid-party".'
