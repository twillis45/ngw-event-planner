## Money and food on a tablet and a laptop (?neu=1), branch neu-vp-money

Boards: MN-D (1440x900), MN-IL (1180x820), FD-D, FD-IL, FD-IP (820x1180). Past 600px the Your money and Food part pages are laid
out as the boards draw them (NeuVpParts.jsx, neu-vp-money.css); the phone keeps its own screens.

- Your money: two raised plates. Left: the figure, the narrow tall well (118x360) with its legend beside it (the line, what the well
  fills to, each band, spent and still to pay), the payment rows. Right: Expected costs, its total, Start to finish.
- Food: the next step as the one lit key with Start to finish under it; the estimate, the list (what is still to buy, in place) and
  who is bringing what beside it. 600 to 1023: step, then path beside bringing, then the list.
- New tokens (neuTokens.json): size colMain, colMainIl, wellW, wellH, swatch, stepMark, avatar, rowCost, rowList, box; radius swatch,
  chip; space stack.
- Found: useKitBox reads the rail once, so on a portrait tablet the part page kept a 300px strip behind it (fixed under [data-neu]
  in CSS: under 1024 the page is the whole screen). The money well's bands were 10px buttons: past 600px the legend rows are the controls.
- Checks: e2e/moneyAndFoodOnABigScreen.spec.mjs (measures against the tokens, neuAudit, 44px, one lit key), and
  test/theDepthLookMoneyFoodBigScreens.test.mjs (static guard, red-proofed).
