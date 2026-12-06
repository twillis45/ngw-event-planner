const L = require('./lib.cjs'); const P = require('./seeds/plans.cjs');
const V = { f30: { ...P.fresh, id: 'e2e-test-b500-f30', guestEstimate: 30 }, f8: { ...P.fresh, id: 'e2e-test-b500-f8', guestEstimate: 8 },
  bday: { ...P.fresh, id: 'e2e-test-b500-bday', type: 'Birthday', name: 'E2E_TEST_ Birthday', foodChoices: { hosting_model: 'Potluck — host makes the main, friends each bring an assigned dish' } },
  dinner: { ...P.fresh, id: 'e2e-test-b500-din', type: 'Dinner Party', name: 'E2E_TEST_ Supper', foodChoices: {} } };
(async () => { const b = await L.launch();
  for (const [k, ev] of Object.entries(V)) { const { ctx, p } = await L.open(b, { w: 1194, h: 834, ev });
    const h = await p.locator('.hero').first().innerText().catch(() => ''); console.log(k, '|', L.flat(h).slice(0, 400)); await ctx.close(); }
  await b.close(); console.log(JSON.stringify(L.state)); })();
