# Lit key zero: every container label classified (2026-12-16)

Owner 12/16/2026: the count-only-falls ratchet (111 labels) is a tolerance, not a fix. This classifies every container-verb label the census found, by code trace, routes the reachable ones through one function, and changes the guard to zero outside a named exception list (`hostv2/test/litKeyExceptions.json`).

Totals (110 census lines before this change): **R reachable and routed: 16**, **E named exceptions: 6**, **N not a key: 89**. After: 94 lines remain, all E or N; the guard (`hostv2/test/theLitKeyNeverNamesTheContainer.test.mjs`) fails on any other.

## The one function
`lib/partPath.partPath`: the engine names the step; a container or empty engine label is replaced by the part's own act for that step (`part.action`). `partPathFor.litKeyFor` hands the same words to Your plan's plate key (`NeuDeskPlan litLabel`). `HostShellV2 heroWorkKey` hands them to the hero (part act, else the action's own words). `phaseProgress.cueActionLabel` = `workWords(cue label)`. `workWords` is the first clause of the step's or cue's own sentence. No label is written per page.

Sinks traced (the lit key is where the words end up): hero `.cta` HostShellV2 ~15995; engineFor label ~18208 (-> partPath action -> PartsKitV2 NeuStepCard/plate key); NeuDeskPlan key; `neu-stuck-go` (nc.actionLabel); calm key (NeuCalmEntry, E). Found by trace, outside the census patterns: `ctaLabelFor` fallback `'Open ' + route` (HostShellV2:813) and CommandCenter `cta: 'Go'` (1505, 2705): both reach the hero only through `heroWorkKey`, which replaces any container words with the part act or `workWords(a.title)`; every other `ctaLabelFor` caller is a `.mini` button.

| file:line | literal | class | evidence |
|---|---|---|---|
| src/lib/budgetRecovery.js:118 | Open the list | N (not a key) | Cut-row actions: render as .mini buttons (HostShellV2 CutRows renderGo, className mini neu-cut-go). Never a lit key. |
| src/lib/budgetRecovery.js:152 | Open the list | N (not a key) | Cut-row actions: render as .mini buttons (HostShellV2 CutRows renderGo, className mini neu-cut-go). Never a lit key. |
| src/lib/budgetRecovery.js:185 | Open the food plan | N (not a key) | Cut-row actions: render as .mini buttons (HostShellV2 CutRows renderGo, className mini neu-cut-go). Never a lit key. |
| src/lib/budgetRecovery.js:208 | Open the crab plan | N (not a key) | Cut-row actions: render as .mini buttons (HostShellV2 CutRows renderGo, className mini neu-cut-go). Never a lit key. |
| src/lib/budgetRecovery.js:258 | Open the vendor | N (not a key) | Cut-row actions: render as .mini buttons (HostShellV2 CutRows renderGo, className mini neu-cut-go). Never a lit key. |
| src/lib/budgetRecovery.js:288 | Open the vendor | N (not a key) | Cut-row actions: render as .mini buttons (HostShellV2 CutRows renderGo, className mini neu-cut-go). Never a lit key. |
| src/lib/budgetRecovery.js:302 | Open the vendor | N (not a key) | Cut-row actions: render as .mini buttons (HostShellV2 CutRows renderGo, className mini neu-cut-go). Never a lit key. |
| src/lib/dayBefore.js:158 | Open plan steps | N (not a key) | `label` is a section row name ("Open plan steps"); `cta` is not read by any renderer (no sec.cta in HostShellV2). |
| src/lib/dayBefore.js:267 | Open the note | N (not a key) | `label` is a section row name ("Open plan steps"); `cta` is not read by any renderer (no sec.cta in HostShellV2). |
| src/lib/dayOfCopy.js:12 | Go enjoy it. Nothing left on ${THE_SCHEDULE}. | N (not a key) | Closing sentence ("Go enjoy it."), not a key. |
| src/lib/eventContextNudges.js:56 | Open the food plan | N (not a key) | Nudge actionLabel: rendered as a .mini button (HostShellV2 nudge row). |
| src/lib/eventContextNudges.js:61 | Open vendors | N (not a key) | Nudge actionLabel: rendered as a .mini button (HostShellV2 nudge row). |
| src/lib/eventContextNudges.js:95 | Open the food plan | N (not a key) | Nudge actionLabel: rendered as a .mini button (HostShellV2 nudge row). |
| src/lib/eventContextNudges.js:143 | Open the food plan | N (not a key) | Nudge actionLabel: rendered as a .mini button (HostShellV2 nudge row). |
| src/lib/eventContextNudges.js:164 | Open the food plan | N (not a key) | Nudge actionLabel: rendered as a .mini button (HostShellV2 nudge row). |
| src/lib/eventContextNudges.js:186 | Open the food plan | N (not a key) | Nudge actionLabel: rendered as a .mini button (HostShellV2 nudge row). |
| src/lib/eventContextNudges.js:204 | Open the food plan | N (not a key) | Nudge actionLabel: rendered as a .mini button (HostShellV2 nudge row). |
| src/lib/eventContextNudges.js:215 | Open the food plan | N (not a key) | Nudge actionLabel: rendered as a .mini button (HostShellV2 nudge row). |
| src/lib/eventContextNudges.js:228 | Open the food plan | N (not a key) | Nudge actionLabel: rendered as a .mini button (HostShellV2 nudge row). |
| src/lib/eventContextNudges.js:244 | Open the food plan | N (not a key) | Nudge actionLabel: rendered as a .mini button (HostShellV2 nudge row). |
| src/lib/eventContextNudges.js:255 | Open the food plan | N (not a key) | Nudge actionLabel: rendered as a .mini button (HostShellV2 nudge row). |
| src/lib/eventContextNudges.js:269 | Open the crab plan | N (not a key) | Nudge actionLabel: rendered as a .mini button (HostShellV2 nudge row). |
| src/lib/eventContextNudges.js:285 | Open the food plan | N (not a key) | Nudge actionLabel: rendered as a .mini button (HostShellV2 nudge row). |
| src/lib/eventContextNudges.js:320 | Open vendors | N (not a key) | Nudge actionLabel: rendered as a .mini button (HostShellV2 nudge row). |
| src/lib/eventContextNudges.js:379 | Open the food plan | N (not a key) | Nudge actionLabel: rendered as a .mini button (HostShellV2 nudge row). |
| src/lib/eventContextNudges.js:403 | Open the food plan | N (not a key) | Nudge actionLabel: rendered as a .mini button (HostShellV2 nudge row). |
| src/lib/eventContextNudges.js:414 | Open the food plan | N (not a key) | Nudge actionLabel: rendered as a .mini button (HostShellV2 nudge row). |
| src/lib/guestPath.js:38 | Open your invite | E (exception) | Guests page lit key (PartsKit path.action). The guests/invite files belong to another builder, and 6 unit and e2e specs pin this label. Owner decision: rename to the work ("Send your invite"). |
| src/lib/lodgingIntel.js:2359 | Open Vrbo | N (not a key) | External links (Open Vrbo), a title sentence, a copy line, and an `act` with no reader outside lodgingIntel. |
| src/lib/lodgingIntel.js:3061 | Go find some places. | N (not a key) | External links (Open Vrbo), a title sentence, a copy line, and an `act` with no reader outside lodgingIntel. |
| src/lib/lodgingIntel.js:3091 | Open the money dates | N (not a key) | External links (Open Vrbo), a title sentence, a copy line, and an `act` with no reader outside lodgingIntel. |
| src/lib/lodgingIntel.js:3537 | next best on your shortlist | N (not a key) | External links (Open Vrbo), a title sentence, a copy line, and an `act` with no reader outside lodgingIntel. |
| src/lib/nextActionRenderer.js:123 | View schedule | E (exception) | Operator persona copy (a planner running events), not the host's plan. Reached only through CommandCenter's component, which hostv2 does not import (it imports eventPlan only). |
| src/lib/partPaths.js:355 | Open now | E (exception) | A step's row label (the calls still open), not a key. The key for that step is its own act ("Make the call"). |
| src/lib/phaseProgress.js:622 | Open the date | R (routed, literal deleted) | CUE_ACTIONS map -> CommandCenter.jsx:2509 `cta: cueActionLabel(i)` -> plan.nextActions -> HostShellV2 hero `.cta` (heroWorkKey) and engineFor label -> partPath action; pickCue `actionLabel` -> NeuStuck `neu-stuck-go`. Now cueActionLabel = workWords(cue label); hero and page use the part act. |
| src/lib/phaseProgress.js:623 | Open the place | R (routed, literal deleted) | CUE_ACTIONS map -> CommandCenter.jsx:2509 `cta: cueActionLabel(i)` -> plan.nextActions -> HostShellV2 hero `.cta` (heroWorkKey) and engineFor label -> partPath action; pickCue `actionLabel` -> NeuStuck `neu-stuck-go`. Now cueActionLabel = workWords(cue label); hero and page use the part act. |
| src/lib/phaseProgress.js:624 | Open the venue field | R (routed, literal deleted) | CUE_ACTIONS map -> CommandCenter.jsx:2509 `cta: cueActionLabel(i)` -> plan.nextActions -> HostShellV2 hero `.cta` (heroWorkKey) and engineFor label -> partPath action; pickCue `actionLabel` -> NeuStuck `neu-stuck-go`. Now cueActionLabel = workWords(cue label); hero and page use the part act. |
| src/lib/phaseProgress.js:625 | Open guests | R (routed, literal deleted) | CUE_ACTIONS map -> CommandCenter.jsx:2509 `cta: cueActionLabel(i)` -> plan.nextActions -> HostShellV2 hero `.cta` (heroWorkKey) and engineFor label -> partPath action; pickCue `actionLabel` -> NeuStuck `neu-stuck-go`. Now cueActionLabel = workWords(cue label); hero and page use the part act. |
| src/lib/phaseProgress.js:626 | Open the food plan | R (routed, literal deleted) | CUE_ACTIONS map -> CommandCenter.jsx:2509 `cta: cueActionLabel(i)` -> plan.nextActions -> HostShellV2 hero `.cta` (heroWorkKey) and engineFor label -> partPath action; pickCue `actionLabel` -> NeuStuck `neu-stuck-go`. Now cueActionLabel = workWords(cue label); hero and page use the part act. |
| src/lib/phaseProgress.js:627 | Open the list | R (routed, literal deleted) | CUE_ACTIONS map -> CommandCenter.jsx:2509 `cta: cueActionLabel(i)` -> plan.nextActions -> HostShellV2 hero `.cta` (heroWorkKey) and engineFor label -> partPath action; pickCue `actionLabel` -> NeuStuck `neu-stuck-go`. Now cueActionLabel = workWords(cue label); hero and page use the part act. |
| src/lib/phaseProgress.js:628 | Open vendors | R (routed, literal deleted) | CUE_ACTIONS map -> CommandCenter.jsx:2509 `cta: cueActionLabel(i)` -> plan.nextActions -> HostShellV2 hero `.cta` (heroWorkKey) and engineFor label -> partPath action; pickCue `actionLabel` -> NeuStuck `neu-stuck-go`. Now cueActionLabel = workWords(cue label); hero and page use the part act. |
| src/lib/phaseProgress.js:629 | Open the backup plan | R (routed, literal deleted) | CUE_ACTIONS map -> CommandCenter.jsx:2509 `cta: cueActionLabel(i)` -> plan.nextActions -> HostShellV2 hero `.cta` (heroWorkKey) and engineFor label -> partPath action; pickCue `actionLabel` -> NeuStuck `neu-stuck-go`. Now cueActionLabel = workWords(cue label); hero and page use the part act. |
| src/lib/phaseProgress.js:630 | Open your money | R (routed, literal deleted) | CUE_ACTIONS map -> CommandCenter.jsx:2509 `cta: cueActionLabel(i)` -> plan.nextActions -> HostShellV2 hero `.cta` (heroWorkKey) and engineFor label -> partPath action; pickCue `actionLabel` -> NeuStuck `neu-stuck-go`. Now cueActionLabel = workWords(cue label); hero and page use the part act. |
| src/lib/phaseProgress.js:631 | Open vendors | R (routed, literal deleted) | CUE_ACTIONS map -> CommandCenter.jsx:2509 `cta: cueActionLabel(i)` -> plan.nextActions -> HostShellV2 hero `.cta` (heroWorkKey) and engineFor label -> partPath action; pickCue `actionLabel` -> NeuStuck `neu-stuck-go`. Now cueActionLabel = workWords(cue label); hero and page use the part act. |
| src/lib/phaseProgress.js:632 | Open guests | R (routed, literal deleted) | CUE_ACTIONS map -> CommandCenter.jsx:2509 `cta: cueActionLabel(i)` -> plan.nextActions -> HostShellV2 hero `.cta` (heroWorkKey) and engineFor label -> partPath action; pickCue `actionLabel` -> NeuStuck `neu-stuck-go`. Now cueActionLabel = workWords(cue label); hero and page use the part act. |
| src/lib/phaseProgress.js:633 | Open the rentals | R (routed, literal deleted) | CUE_ACTIONS map -> CommandCenter.jsx:2509 `cta: cueActionLabel(i)` -> plan.nextActions -> HostShellV2 hero `.cta` (heroWorkKey) and engineFor label -> partPath action; pickCue `actionLabel` -> NeuStuck `neu-stuck-go`. Now cueActionLabel = workWords(cue label); hero and page use the part act. |
| src/lib/phaseProgress.js:634 | Open the day plan | R (routed, literal deleted) | CUE_ACTIONS map -> CommandCenter.jsx:2509 `cta: cueActionLabel(i)` -> plan.nextActions -> HostShellV2 hero `.cta` (heroWorkKey) and engineFor label -> partPath action; pickCue `actionLabel` -> NeuStuck `neu-stuck-go`. Now cueActionLabel = workWords(cue label); hero and page use the part act. |
| src/lib/phaseProgress.js:641 | Open where everyone stays | R (routed, literal deleted) | CUE_ACTIONS map -> CommandCenter.jsx:2509 `cta: cueActionLabel(i)` -> plan.nextActions -> HostShellV2 hero `.cta` (heroWorkKey) and engineFor label -> partPath action; pickCue `actionLabel` -> NeuStuck `neu-stuck-go`. Now cueActionLabel = workWords(cue label); hero and page use the part act. |
| src/lib/phaseProgress.js:642 | Open the crab order | R (routed, literal deleted) | CUE_ACTIONS map -> CommandCenter.jsx:2509 `cta: cueActionLabel(i)` -> plan.nextActions -> HostShellV2 hero `.cta` (heroWorkKey) and engineFor label -> partPath action; pickCue `actionLabel` -> NeuStuck `neu-stuck-go`. Now cueActionLabel = workWords(cue label); hero and page use the part act. |
| src/lib/phaseProgress.js:643 | Open what matters most | R (routed, literal deleted) | CUE_ACTIONS map -> CommandCenter.jsx:2509 `cta: cueActionLabel(i)` -> plan.nextActions -> HostShellV2 hero `.cta` (heroWorkKey) and engineFor label -> partPath action; pickCue `actionLabel` -> NeuStuck `neu-stuck-go`. Now cueActionLabel = workWords(cue label); hero and page use the part act. |
| src/lib/phaseProgress.js:706 | Open the day plan | E (exception) | Live-day nextCue (event day): the Day page and its hero belong to the Day builder. |
| src/lib/planHeroCopy.js:90 | Open what to settle | N (not a key) | Imported only by src/App.js (the frozen legacy app), not by hostv2. |
| src/lib/planHeroCopy.js:105 | Open what to settle | N (not a key) | Imported only by src/App.js (the frozen legacy app), not by hostv2. |
| src/lib/planHeroCopy.js:122 | Open the list | N (not a key) | Imported only by src/App.js (the frozen legacy app), not by hostv2. |
| src/lib/playbooks/index.js:2514 | Open the list | E (exception) | A buy reminder's cta input. It reaches the hero, where heroWorkKey replaces any container cta with the part's own act ("Shop the list"); the guard asserts that sink below. |
| src/lib/procurement.js:140 | Go one size down | N (not a key) | "Go one size down" is a verb phrase naming the work. |
| src/lib/stepTarget.js:58 | Open the day | N (not a key) | Row-button labels (checklistActionFor .mini). The hero no longer reads them: CommandCenter's urgent-step tier takes the step's own words (workWords). |
| src/lib/stepTarget.js:59 | Open guests | N (not a key) | Row-button labels (checklistActionFor .mini). The hero no longer reads them: CommandCenter's urgent-step tier takes the step's own words (workWords). |
| src/lib/stepTarget.js:60 | Open your guest list | N (not a key) | Row-button labels (checklistActionFor .mini). The hero no longer reads them: CommandCenter's urgent-step tier takes the step's own words (workWords). |
| src/lib/stepTarget.js:64 | Open the list | N (not a key) | Row-button labels (checklistActionFor .mini). The hero no longer reads them: CommandCenter's urgent-step tier takes the step's own words (workWords). |
| src/lib/stepTarget.js:66 | Open the allergy counts | N (not a key) | Row-button labels (checklistActionFor .mini). The hero no longer reads them: CommandCenter's urgent-step tier takes the step's own words (workWords). |
| src/lib/stepTarget.js:68 | Open the paperwork | N (not a key) | Row-button labels (checklistActionFor .mini). The hero no longer reads them: CommandCenter's urgent-step tier takes the step's own words (workWords). |
| src/lib/stepTarget.js:70 | Open your vendors | N (not a key) | Row-button labels (checklistActionFor .mini). The hero no longer reads them: CommandCenter's urgent-step tier takes the step's own words (workWords). |
| src/lib/stepTarget.js:71 | Open the parking note | N (not a key) | Row-button labels (checklistActionFor .mini). The hero no longer reads them: CommandCenter's urgent-step tier takes the step's own words (workWords). |
| src/lib/stepTarget.js:72 | Open rides | N (not a key) | Row-button labels (checklistActionFor .mini). The hero no longer reads them: CommandCenter's urgent-step tier takes the step's own words (workWords). |
| src/lib/stepTarget.js:73 | Open the stay | N (not a key) | Row-button labels (checklistActionFor .mini). The hero no longer reads them: CommandCenter's urgent-step tier takes the step's own words (workWords). |
| src/lib/stepTarget.js:82 | Open arrivals | N (not a key) | Row-button labels (checklistActionFor .mini). The hero no longer reads them: CommandCenter's urgent-step tier takes the step's own words (workWords). |
| src/lib/stepTarget.js:83 | Open the airports | N (not a key) | Row-button labels (checklistActionFor .mini). The hero no longer reads them: CommandCenter's urgent-step tier takes the step's own words (workWords). |
| src/lib/stepTarget.js:86 | Open the flights | N (not a key) | Row-button labels (checklistActionFor .mini). The hero no longer reads them: CommandCenter's urgent-step tier takes the step's own words (workWords). |
| src/lib/stepTarget.js:87 | Open travel & stays | N (not a key) | Row-button labels (checklistActionFor .mini). The hero no longer reads them: CommandCenter's urgent-step tier takes the step's own words (workWords). |
| src/lib/stepTarget.js:88 | Open where everyone stays | N (not a key) | Row-button labels (checklistActionFor .mini). The hero no longer reads them: CommandCenter's urgent-step tier takes the step's own words (workWords). |
| src/lib/stepTarget.js:89 | Open Your days | N (not a key) | Row-button labels (checklistActionFor .mini). The hero no longer reads them: CommandCenter's urgent-step tier takes the step's own words (workWords). |
| src/lib/stepTarget.js:90 | Open the dinner | N (not a key) | Row-button labels (checklistActionFor .mini). The hero no longer reads them: CommandCenter's urgent-step tier takes the step's own words (workWords). |
| src/lib/stepTarget.js:91 | Open Venue | N (not a key) | Row-button labels (checklistActionFor .mini). The hero no longer reads them: CommandCenter's urgent-step tier takes the step's own words (workWords). |
| src/lib/stepTarget.js:92 | Open the details | N (not a key) | Row-button labels (checklistActionFor .mini). The hero no longer reads them: CommandCenter's urgent-step tier takes the step's own words (workWords). |
| src/lib/stepTarget.js:93 | Open the invite | N (not a key) | Row-button labels (checklistActionFor .mini). The hero no longer reads them: CommandCenter's urgent-step tier takes the step's own words (workWords). |
| src/lib/stepTarget.js:94 | Open share & invite | N (not a key) | Row-button labels (checklistActionFor .mini). The hero no longer reads them: CommandCenter's urgent-step tier takes the step's own words (workWords). |
| src/lib/stepTarget.js:95 | Open updates to everyone | N (not a key) | Row-button labels (checklistActionFor .mini). The hero no longer reads them: CommandCenter's urgent-step tier takes the step's own words (workWords). |
| src/lib/stepTarget.js:96 | Open your money | N (not a key) | Row-button labels (checklistActionFor .mini). The hero no longer reads them: CommandCenter's urgent-step tier takes the step's own words (workWords). |
| src/lib/stepTarget.js:97 | Open your sponsors | N (not a key) | Row-button labels (checklistActionFor .mini). The hero no longer reads them: CommandCenter's urgent-step tier takes the step's own words (workWords). |
| src/lib/stepTarget.js:101 | Open the space list | N (not a key) | Row-button labels (checklistActionFor .mini). The hero no longer reads them: CommandCenter's urgent-step tier takes the step's own words (workWords). |
| src/lib/stepTarget.js:102 | Open the place notes | N (not a key) | Row-button labels (checklistActionFor .mini). The hero no longer reads them: CommandCenter's urgent-step tier takes the step's own words (workWords). |
| src/lib/stepTarget.js:103 | Open the place rules | N (not a key) | Row-button labels (checklistActionFor .mini). The hero no longer reads them: CommandCenter's urgent-step tier takes the step's own words (workWords). |
| src/lib/stepTarget.js:104 | Open the borrowed list | N (not a key) | Row-button labels (checklistActionFor .mini). The hero no longer reads them: CommandCenter's urgent-step tier takes the step's own words (workWords). |
| src/lib/stepTarget.js:106 | Open the nudge | N (not a key) | Row-button labels (checklistActionFor .mini). The hero no longer reads them: CommandCenter's urgent-step tier takes the step's own words (workWords). |
| src/lib/stepTarget.js:113 | Open the crab plan | N (not a key) | Row-button labels (checklistActionFor .mini). The hero no longer reads them: CommandCenter's urgent-step tier takes the step's own words (workWords). |
| src/lib/stepTarget.js:124 | Open seating | N (not a key) | Row-button labels (checklistActionFor .mini). The hero no longer reads them: CommandCenter's urgent-step tier takes the step's own words (workWords). |
| src/lib/stepTarget.js:125 | Open the timeline | N (not a key) | Row-button labels (checklistActionFor .mini). The hero no longer reads them: CommandCenter's urgent-step tier takes the step's own words (workWords). |
| src/lib/stepTarget.js:126 | Open your money | N (not a key) | Row-button labels (checklistActionFor .mini). The hero no longer reads them: CommandCenter's urgent-step tier takes the step's own words (workWords). |
| src/lib/stepTarget.js:127 | Open the food plan | N (not a key) | Row-button labels (checklistActionFor .mini). The hero no longer reads them: CommandCenter's urgent-step tier takes the step's own words (workWords). |
| src/lib/vendorIntelligence.js:734 | Open closeout | N (not a key) | Vendor card links (.vd-link) and copilot copy; not lit keys. |
| src/lib/vendorIntelligence.js:822 | Open vendor | N (not a key) | Vendor card links (.vd-link) and copilot copy; not lit keys. |
| src/lib/vendorIntelligence.js:833 | Open timeline | N (not a key) | Vendor card links (.vd-link) and copilot copy; not lit keys. |
| src/lib/vendorIntelligence.js:900 | Open vendor | N (not a key) | Vendor card links (.vd-link) and copilot copy; not lit keys. |
| src/lib/vendorIntelligence.js:909 | Open vendor | N (not a key) | Vendor card links (.vd-link) and copilot copy; not lit keys. |
| src/lib/vendorIntelligence.js:1053 | Open vendor details | N (not a key) | Vendor card links (.vd-link) and copilot copy; not lit keys. |
| src/lib/vendorIntelligence.js:1062 | Open vendor details | N (not a key) | Vendor card links (.vd-link) and copilot copy; not lit keys. |
| hostv2/src/CallsPartPage.jsx:102 | Open now | N (not a key) | A hero status label ("Open now" of N calls), not a key. |
| hostv2/src/HostShellV2.jsx:29423 | Open the contract | N (not a key) | Toast action button ("Open the contract"), not a lit key. |
| hostv2/src/LodgingCockpit.jsx:300 | START HERE | N (not a key) | Panel heading (START HERE). |
| hostv2/src/NeuBxB.jsx:113 | Start to finish | N (not a key) | Pane heading (Start to finish). |
| hostv2/src/NeuCalmEntry.jsx:73 | Open the plan | E (exception) | The calm screen: nothing is open, and its one key is the only door to the plan. Owner decision: show the key unlit, or say what is next. |
| hostv2/src/NeuGuestsPair.jsx:64 | Open | N (not a key) | A status readout label (Open), not a key. |
| hostv2/src/NeuInviteDesign.jsx:436 | Next look | N (not a key) | aria-label of a stepper arrow (Next look). |
| hostv2/src/NeuShellRail.jsx:24 | Open the calendar | N (not a key) | aria-label of the rail's calendar button. |
| hostv2/src/NeuStuck.jsx:10 | Next move | N (not a key) | A section heading (Next move); the key beside it is nc.actionLabel, now the cue's own words. |
| hostv2/src/PhotoStrip.jsx:78 | Next photo | N (not a key) | aria-label (Next photo). |
| hostv2/src/PhotoStrip.jsx:103 | Next photo | N (not a key) | aria-label (Next photo). |
| hostv2/src/PhotoViewer.jsx:78 | Next photo | N (not a key) | aria-label (Next photo). |
| hostv2/src/ReceiptSheet.jsx:251 | View the receipt photo larger | N (not a key) | aria-label (View the receipt photo larger). |
| hostv2/src/ReceiptSheet.jsx:362 | View the receipt photo larger | N (not a key) | aria-label (View the receipt photo larger). |

## Not verified here
The census is static plus unit tests. The browser census (`hostv2/e2e/theLitKeyNamesTheWork.spec.mjs`) is the ground truth for every screen and had not landed when this was written; see the handoff.
