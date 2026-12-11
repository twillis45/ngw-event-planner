## 2026-12-10 · invite-stocks — invite stocks: linen, leather and heavy ivory grounds

Branch `invite-stocks` (not merged; never on `neu-preview`). Six textured grounds that ride the existing papers mechanism, so `event.inviteStyle` keeps its shape (`<key>[:flat|:silver|:rose][:debossed]`) and nothing saved before changes.

- Single source: `INVITE_STOCKS` in `src/lib/inviteTone.js`. `inviteLooks`, `inviteCard` (the flat picture), `InviteV2` (`data-stock`, `data-press`), the Looks deck and the classic `InviteDesignSheet` (new "Stock" group) all read it. `INVITE_PAPERS` is untouched.
- The texture is one JPEG tile per stock in `hostv2/src/assets/stocks/` drawn in the existing `.inv2-sheet::before` layer (no blend mode). The flat ground color is the fallback. Sources, licenses (CC0), params and flat colors: `docs/STOCKS.md`.
- Flat picture (email, print): ground, ink, one flat foil ink, no texture, no gradient. Contrast gates per stock in `src/lib/__tests__/theInviteStocks.test.js` (4.5:1 text, 3:1 display foil).
- Left out: mirror shading, copper, raised emboss, "thick stock" and light-stock small-copy impression, debossed on cream and ivory (not shown to read cleanly), "embossed" as a finish for plain ink (it is offered only with foil, otherwise the menu says Flat).
- Migrated two tests that counted papers (`thePaperFoilsAndFinish`, `theLooksDeckReadsOneWay`), with dated comments.
- Not verified: the legacy CRA path (`App.js` is frozen) with stock keys; a real device's look of the texture.

Seams for the neu editor (`NeuInviteDesign`, `NeuInviteStep`, `neu-invite.css`, untouched here):
- Read stocks through `INVITE_STOCKS` / `INVITE_STOCK_FAMILIES` and the stock-aware `inviteLooks` / `lookFoils` / `lookFinishes`.
- Render the preview through `InviteV2` so `data-stock` and `data-press` are set (`data-press` now also applies with foil off on a stock).
- Do not override `.inv2-sheet::before` background or opacity; the tile URLs are emitted by Vite as `/assets/<key>__...-hash.jpg`.
- The classic Stock group lives only in `InviteDesignSheet.jsx`.
