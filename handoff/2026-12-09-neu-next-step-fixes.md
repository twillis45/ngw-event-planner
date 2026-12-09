## 2026-12-09 · neu-next-step-fixes — the runway end and the money panel (?neu=1)

Owner screenshot 12/9 13:03 ("looks weird"; the runway end and the amber line circled).

- Runway: "Today" no longer sits under the far end (the day); the day bead sits just past the track so a step due last cannot land on it; step marks are ink, a late step keeps its amber LED.
- Money panel: "$N over, expected" is ink with a small amber LED (amber text reads brown in light); the bar is a carved well with an ink fill.
- Test: `hostv2/test/theDepthLookNextStepReads.test.mjs`. Flag-only CSS.
- Owner screenshot 12/9 13:16: the runway's day bead still touched a last-due mark (now 24px clear). On Change your budget, "Use it" (disabled until a number is typed) wore the lit glow on a linen key: a disabled \`.cta\` is flat, quiet and never lit. Size choices (\`TierRow\`, now \`.tier-row\`) are raised keys, the one in use pressed, "our pick" an ink dot.
- Owner screenshots 12/9 13:35: Your plan's green "Done" pills are plain ink words and a done section's row is pressed; the reconfirm card loses its amber bar, border and eyebrow colour (a raised card, one amber LED on the eyebrow).
