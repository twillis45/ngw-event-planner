# Microphone and haptics (owner report 12/15/2026, 19:12)

Branch `neu-mic-haptics`. Builder record: a builder does not score its own work. Everything below is "verified in Chromium
(Playwright, faked `SpeechRecognition`, spied `navigator.vibrate`); NOT verified on a Samsung device".

## A. Microphone

### What the feature is
"Or speak it instead" on the creation screen (hostv2 `CreatePage.jsx`, logic in `HostShellV2.jsx`) dictates into the
sentence field with the **Web Speech API** (`SpeechRecognition` / `webkitSpeechRecognition`). There is no MediaRecorder or
backend transcription anywhere (`grep getUserMedia|MediaRecorder` finds nothing). The legacy CRA `VoiceButton`
(`src/App.js`, notes fields) uses the same API. That API is Chrome-engine only, needs a network round trip to the browser
vendor's service, and fails differently in Samsung Internet and iOS WebViews.

### Prior work read first
`git log -S SpeechRecognition` (4284ef048, fd7f6c3cd) and HANDOFF.md ~11109: a per-code toast was added, and an
auto-restart for iOS ending sessions. The failure paths themselves were never exercised in a browser.

### Root cause, with evidence (and what is NOT proven)
There is **no Permissions-Policy header or meta, no CSP rule, no iframe `allow=`** involved: grep of `render.yaml`,
`hostv2/index.html`, `cspPolicy.mjs`, `vite.config.js` finds no `microphone` directive. The host config is not the cause.

What is proven (red run, 11 of 12 tests failing against the pre-fix build, `e2e/theMicSaysWhatHappened.spec.mjs`):
every failure was either a 3.4 s toast or nothing, and four code paths were plainly wrong:

| Scenario | Before | After |
|---|---|---|
| Browser has no speech engine | live "Or speak it instead" door; a tap toasts for 3.4 s | no door; persistent line "Voice typing isn't available in this browser. Type above, or tap the microphone key on your keyboard." |
| `not-allowed` (permission denied/blocked) | toast "Mic is blocked. Allow it in your browser settings" for 3.4 s | persistent: blocked for this site, lock icon > Site settings > Microphone > Allow |
| `service-not-allowed` (Samsung Internet's likely code: engine absent, mic fine) | same "Mic is blocked" (wrong cause) | "isn't available in this browser" (not "blocked") |
| `network` | toast | persistent "needs an internet connection" |
| `audio-capture` | toast | persistent "No microphone found" |
| Engine starts then ends at once, no error (a known Android Chrome behavior) | restarted 40 times, then silently settled | after two instant ends: "Voice typing didn't start. Check the microphone permission" |
| Double tap | two recognizers built (stale `listening`) | one (guard inside the controller) |
| Stop with nothing heard | silent | "I didn't hear anything. Try again closer to the microphone." |
| Page goes to the background | mic stays open | stopped on `visibilitychange` |
| After a result, stop | focus left on the button | focus returns to the sentence field |

**Most likely cause of "not working for a long time" on the Samsung: Samsung Internet exposes `webkitSpeechRecognition` but
raises `service-not-allowed` or `network`, which the old code reported as a blocked mic for 3.4 s.** This is a hypothesis
from the code paths and public behavior of that browser; I could not reproduce it without the device. The `?micdebug=1`
line exists so the owner can read the real code in one glance.

### Fix (one module)
`src/lib/voiceInput.js` is the single home: `voiceProblem(code)` (wording), `createVoice()` (restart-while-wanted, fast-end
give-up, double-tap guard, de-duplicated finals vs interim, idle stop), `micCheckLine()` (diagnostic), `MIC_DEBUG`.
`HostShellV2.jsx` and the legacy `VoiceButton` both read `voiceProblem`. Messages live in `#voice-status`
(role=status), not a toast.

### Tests
- Red: 11 failed, 1 passed (the negative) against the pre-fix build. Green: 12 passed; the two older voice specs
  (`theSubmitSurvivesTheKeyboard`, `typingIsSubmitting`) still pass.
- `hostv2/test/voiceInputController.test.mjs` (vitest). Red-proof: removing the `if (want) return false` guard fails the
  double-tap case; widening the give-up thresholds fails the instant-end case. Both watched failing, then restored.
- Screenshots (read): `hostv2/review-artifacts/mic-haptics/mic-{listening,denied,unsupported}-{390,1440}.png`.

### NOT verified
Samsung Internet and Chrome on the Samsung; real Google speech service; real OS permission prompts; iOS Safari. Android
Chrome duplicate-text quirks are handled by accumulating finals and showing interim separately, but not observed on a device.
Not touched: the legacy `VoiceButton` keeps its own start/stop (only its wording was unified).

### Owner manual test (4 steps, Samsung)
1. Open the app in Chrome on the Samsung with `?micdebug=1` added to the address, tap New plan.
2. Read the grey line under "Or speak it instead": `secure`, `SpeechRecognition`, `permission`, `last error`, `UA`.
3. Tap "Or speak it instead", say "crab feast for 20". Note what appears (text, or the red-flag sentence under the door).
4. Repeat in Samsung Internet. Send me the grey line from each (it shows the last error code).

## B. Haptics

### What the canvas says
Board M1: "Light tap on press; success on hold complete". Board FL1: tick `[8,40,8]` ms (also in `neuTokens.json` as
`haptic.tick`). The canvas gives shapes and the 8 ms numbers; no Android perceptibility floor.

### Canvas vs build vs Android
| Role | Canvas | Build before | Build now | Why |
|---|---|---|---|---|
| press (tap) | light tap, 8 ms (`haptic.tap`) | 22 (engine), 8 to 12 (raw callers) | 28 | Android motors need roughly 25 to 40 ms; 8 ms fires and renders nothing |
| select / notch | 5 ms | 26 / raw 6, 8 | 26 | one pulse above the floor |
| tick | [8,40,8] | raw [8,40,8] (2 callers); engine "tick" mapped to a single 26 | [26,40,26] | keeps tick-gap-tick |
| success (hold complete) | success | raw 12 (hold) and [12,70,12] | [26,40,26] | keeps double shape |
| lock / seal / warning / error | not on canvas | `[0,28,45,55]` etc.: a leading 0 means a PAUSE then one buzz, so "doubles" and "triplets" were single buzzes | `[30,50,45]`, `[30,50,45,50,60]`, `[40,60,40]`, `[40,40,40]` | real pulses |

**Departure from the canvas durations is an owner call (b).** The shapes are kept; the numbers are scaled about 3x to clear
`HAPTIC_FLOOR_MS = 25`. **Undo:** lower the numbers in `VIBE_BANDS` (one object, `src/lib/feedback.js`). `neuTokens.json`'s
`haptic` block still records the canvas values, unchanged.

**Design gap (b):** the canvas states durations but no perceptibility floor and no activation rule. Draft "Haptic roles"
for the owner to put on the canvas (I did not edit the canvas):
1. tick (selection, dial notch, swipe): one 26 ms pulse.
2. press (every key, the sunken swap): one 28 ms pulse on release.
3. tick-gap-tick (a state landed, FL1 tick): 26, 40, 26 ms.
4. success (hold-to-send complete, sent): 26, 40, 26 ms. Lit action = success.
5. warn: 40, 60, 40 ms. Floor: no pulse under 25 ms. Off for reduced motion and the Haptics switch.

### Findings
- A **Haptics setting exists** (Look & sound, `ngw-haptics`) and is honored by `haptic()` and `buzz()`; reduced motion too.
  I added no setting.
- Press haptics fire on **click** (after pointerup), the one moment Chrome grants activation for touch; pointerdown would be
  blocked on the first touch. Never on hover or scroll (guarded).
- Seven call sites bypassed the engine with raw `navigator.vibrate` and 6 to 12 ms (HoldToSend, NeuInviteDesign,
  NeuCalendarRail pinch, InviteV2 x2, NeuItemSheet, guestsKit PartPage, notificationSound); they now call `haptic(role)`.
  They also now honor the Haptics switch and reduced motion, which they ignored.
- Not changed: iOS (no `navigator.vibrate`; the hidden-switch tap in `neuPress.iosTap` remains).

### Tests
`hostv2/test/hapticRoles.test.mjs`: floor on every pulse, no leading pause, each role defined once, only the engine calls
`navigator.vibrate`, no literal durations at call sites, every role used exists, no hover/scroll triggers. Red: 4 of 8 failed
against `origin/neu-preview`; green 8 of 8. Red-proof: lowering `tap` to 8 fails the floor test; reintroducing
`navigator.vibrate(8)` in HoldToSend fails the single-caller test. Jest `oneFeedbackVocabulary` and `notificationSound` pass.
`e2e/theHapticsAreFelt.spec.mjs` spies the call in Chromium. Call table, press on a button: one call, `28` ms, page visible. 4 of 5 passed on the built bundle; the 5th (Haptics switch off means zero calls) failed because the SPEC cleared localStorage after setting the flag. The spec is fixed, but the re-run could not get a Playwright slot (slot 0's port 5233 was held by another agent's preview for 30+ minutes), so **that one test is not re-run green**. The engine path it covers (`haptic()` reads `ngw-haptics`) is the same code the older press tests exercise.

### NOT verified
That any of it is **felt** on a Samsung. Calls and durations are verified in Chromium; felt-on-device is not verified.

### Owner manual test (3 steps)
1. Android Settings > Sounds and vibration > Vibration intensity > Touch feedback: raise it; turn off battery saver. In
   Chrome, Site settings for this site: Vibration (if listed) allowed.
2. In the app, You and settings > Look and sound: Haptics on. Tap any button: expect one light tap.
3. Hold Send to complete it: expect a double pulse. Tell me which of tap, double, none you felt.
