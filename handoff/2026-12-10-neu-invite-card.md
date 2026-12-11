## 2026-12-10 — the invite card is the editor under ?neu=1 (canvas IV0 to IV7, Light-IV0 to 7)

Branch `neu-invite-card`. Behind `neuMode` only; the plain invite design page is the same code, renamed `PlainInviteDesignPage` inside a wrapper.

**What moved.** "Design your invite" under the flag is the card itself (`hostv2/src/NeuInviteDesign.jsx`), the guest's real page in a same-origin frame (`?invite-preview=<id>~neu&edit=1`).
- Tap a part: words go to the words editor (IV2), Hosted by / photo / contact to the who-it's-from sheet (IV6), Replies by to its sheet.
- Swipe or the arrows for the next look (`lib/inviteLooks` order, "N of n looks"); pinch or "See all n" shows the grid (IV3).
- Hold 600 ms (`SEND_HOLD_MS`) turns the card over (IV4: layout, arrangement, Replies by, Artwork when there is one).
- Papers carry Foil and Finish (IV5), saved through `inviteDesignEdit`, the same write as the plain page.
- Missing optional fields are dashed sockets drawn on the card (`inviteSockets.js`, drawn by `InviteV2` when `?edit=1`): "Replies by +", "+ How guests reach you", "+ Hosted by", plus the day, time, place gaps from `inviteGaps` in the needs-you light.
- One lit key, "Looks right": saves the look and a new field `inviteLooksRightAt` (ISO), then goes back.
- The plan's Next step (`NeuInviteStep.jsx`, rendered from the hero when the step's route is `guests/invites`): "Your invite · made for you / Does it look right?", then after Looks right "Your invite · looks right / Send it to the N on your list", hold to send (opens the same send door, so the pre-send check runs), "Change the card".

**Files.** New: `hostv2/src/NeuInviteDesign.jsx`, `NeuInviteStep.jsx`, `inviteSockets.js`, `neu-invite.css` (imported from `neu.css`), `hostv2/test/theInviteCardIsTheEditor.test.mjs` (node:test). Changed: `InviteV2.jsx` (`data-edit` hooks, `previewEdit` face-only mode, sockets), `main.jsx` (`?edit=`), `GuestsKitV2.jsx` (`neu` prop, `neuInvite` in the kit host), `src/guestsKit/InviteDesignPage.jsx` (wrapper), `HostShellV2.jsx` (`neu={neuMode}`, the hero step). `src/App.js` untouched.

**QA.** Local esbuild build, Playwright 390x844 @2x, dark and light: front, swipe, grid, paper foil/finish, back, words, who-it's-from. Source test passes with `node --test`. vitest was not run (network off).

**Traps.**
- `inviteLooksRightAt` is a new event field; nothing whitelists event fields, so it persists with the event, but no guest-facing page reads it.
- The step's two states were checked on a harness render with a made-up plan; the sample's first Next step is the caterer, so the live hero swap needs a fresh plan where the invite comes first.
- The frame is its own document, so the `--neu-status-*` lights are copied into it on load (`NeuCardPicture`).
