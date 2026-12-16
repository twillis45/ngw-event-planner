## 2026-12-15 — neu-mic-haptics: the mic says what went wrong; haptics clear the Android floor

Owner report 12/15 19:12: "fix audio input - microphone issue" and "I don't feel any feedback on samsung for haptic".

- **Mic.** `src/lib/voiceInput.js` is the one voice module (wording, restart/give-up/double-tap controller, `?micdebug=1`
  line). The creation screen shows a persistent `#voice-status` line per failure and hides the door when unsupported.
  Spec `e2e/theMicSaysWhatHappened.spec.mjs` (red 11 of 12, then 12 of 12), `test/voiceInputController.test.mjs`.
- **Haptics.** `VIBE_BANDS` in `src/lib/feedback.js` is the ladder; `HAPTIC_FLOOR_MS = 25`; seven raw `navigator.vibrate`
  callers folded into `haptic(role)`; old "doubles" were pause-then-one-buzz. Guard `test/hapticRoles.test.mjs`.
- **Owner calls.** (b) durations depart from canvas M1/FL1 (8 ms) to clear the floor; undo = lower `VIBE_BANDS`.
  (b) canvas has no floor or activation rule: 5-line "Haptic roles" draft is in docs/audits/2026-12-15_MIC_HAPTICS.md.
- **Not verified.** Samsung device, real speech service, felt haptics. Audit has the manual tests.
- Files: see docs/audits/2026-12-15_MIC_HAPTICS.md. Trap: the build gate allows one `e2e:build` at a time; a monitor
  `sleep` over about 10 minutes is killed (exit 144), so wait on a log file instead.
