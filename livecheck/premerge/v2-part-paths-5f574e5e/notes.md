# #372 pre-merge (v2-part-paths 5f574e5e): Food's lit step matches its button — PASS

- **Plan:** the same made-up plan that showed the finding on 161c7fb5 and on live 957c3707. That's parts-367's EV: Dinner Party, 12 guests by count, 30 days out, no guests, vendors, budget or timeline.
- **Food at 390 and 1194,** with ?parts=new and with ?parts=new&shell=new:
  - path `menu:now diet:later list:done bought:later`;
  - button **"Make the 2 menu calls"**.
  - Before: `menu:later diet:later list:done bought:now` with the button "Plan food".
  - litPastOpen is false, 0 page errors, and the button opens its sheet.
- **Venue and Money:** unchanged (one question first), ok.
- **e2e reach:** hostv2 at 390 and 1194 focus Phone, 0 page errors.
- **import set** (import-flow, import-esc, list-tags): clean.
