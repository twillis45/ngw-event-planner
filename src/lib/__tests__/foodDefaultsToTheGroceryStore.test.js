// FOOD DEFAULTS TO THE GROCERY STORE (owner ruling, 12/5/2026):
// "Default food source should be grocery store not butcher".
//
// THE CLASS. `DEFAULT_SOURCING` was two things at once: the tier a plan with
// no choice uses, and the tier the playbooks' authored bands are quoted at
// (the one tier the engine leaves on the authored base). Flipping it alone
// re-priced every host who had EXPLICITLY picked butcher: measured at 15
// guests, 15 of 47 playbooks moved (Dinner Party $290-815 -> $265-745). So the
// default choice and the price base are now two names, and every surface that
// shows "where this comes from" (the store chip on a row, the store run, the
// receipt it names, the "How it's sourced" row, the Sourcing card) reads the
// one default through the engine.
//
// The grocery factor is the measured per-channel ratio (owner decision,
// option (b)): the mean of per-item midpoint ratios over the canonical table.
import { ALL_PLAYBOOKS, playbookFoodPlan } from "../playbooks";
import {
  DEFAULT_SOURCING, PRICE_BASE_TIER, SOURCING_TIERS, sourcingTier, isProteinItem, comparableRows,
  SOURCING_TIERS_PROVENANCE, CANONICAL_PROTEIN_PRICES,
} from "../sourcing";
import { MONEY_SOURCES } from "../budgetEstimator/moneyProvenance";

const future = (() => { const d = new Date("2026-01-01T00:00:00"); d.setDate(d.getDate() + 40); return d.toISOString().slice(0, 10); })();
const ev = (type, extra = {}) => ({ id: "e", type, date: future, guestCount: 15, guestEstimate: 15, ...extra });
const isProteinRow = (i) => i && i.cat === "food" && isProteinItem(i.item);

describe("a plan with no choice yet buys its food at the grocery store", () => {
  test("the default tier is grocery, and an unknown tier falls back to it", () => {
    expect(DEFAULT_SOURCING).toBe("grocery");
    expect(sourcingTier(undefined).id).toBe("grocery");
    expect(sourcingTier(null).id).toBe("grocery");
    expect(sourcingTier("no-such-tier").id).toBe("grocery");
  });

  test("the default copy names the grocery run, never a butcher pickup", () => {
    const t = sourcingTier(undefined);
    expect(t.label).not.toMatch(/butcher/i);
    expect(t.note).not.toMatch(/butcher|day-before/i);
  });

  test("a new Cookout plan: grocery tier, grocery store first on every protein row, grocery prices", () => {
    const fresh = playbookFoodPlan(ev("The Cookout"));
    const picked = playbookFoodPlan(ev("The Cookout", { sourcing: "grocery" }));
    expect(fresh.sourcing).toBe("grocery");
    const proteins = fresh.list.filter(isProteinRow);
    expect(proteins.length).toBeGreaterThan(2);
    for (const p of proteins) expect(`${p.id} store chip: ${p.where[0]}`).toMatch(/grocery/i);
    // Same money as a host who picked grocery, line for line.
    expect([fresh.foodLow, fresh.foodHigh]).toEqual([picked.foodLow, picked.foodHigh]);
    for (const p of proteins) {
      const q = picked.list.find((x) => x.id === p.id);
      expect([p.id, p.low, p.high]).toEqual([q.id, q.low, q.high]);
    }
    // The ribs carry an authored grocery band ([5, 8] a pound), not the butcher one.
    const ribs = fresh.list.find((i) => i.id === "p_ribs");
    expect(ribs.perUnitLow / ribs.perUnitHigh).toBeCloseTo(5 / 8, 5);
    // The Sourcing card marks grocery as the current tier.
    expect(fresh.sourcingKey).toBeTruthy();
  });
});

// Every playbook, every option of every decision: no row's first store is a
// butcher unless the host chose butcher.
const variants = (pb) => {
  const out = [{}];
  for (const d of pb.decisions || []) {
    for (const o of (Array.isArray(d.options) ? d.options : [])) {
      if (typeof o === "string") out.push({ foodChoices: { [d.id]: o } });
    }
  }
  return out;
};

describe("sweep: no row defaults to a butcher unless the host chose it", () => {
  test("every playbook x every decision option, no sourcing set", () => {
    const hits = [];
    let rows = 0;
    for (const pb of ALL_PLAYBOOKS) {
      for (const extra of variants(pb)) {
        const plan = playbookFoodPlan(ev(pb.type, extra));
        for (const i of plan.list) {
          rows++;
          const first = Array.isArray(i.where) ? i.where[0] : null;
          if (/butcher/i.test(String(first || ""))) hits.push(`${pb.type} ${JSON.stringify(extra)} ${i.id}: ${first}`);
        }
        for (const e of plan.effectiveItems || []) {
          const s = e && e.source && e.source.store;
          if (/butcher/i.test(String(s || ""))) hits.push(`${pb.type} effectiveItem ${e.id}: ${s}`);
        }
      }
    }
    expect(rows).toBeGreaterThan(5000);
    expect([...new Set(hits)]).toEqual([]);
  });

  test("a host who picks butcher still gets the butcher first", () => {
    const plan = playbookFoodPlan(ev("The Cookout", { sourcing: "butcher" }));
    expect(plan.sourcing).toBe("butcher");
    expect(plan.list.find((i) => i.id === "p_ribs").where[0]).toMatch(/butcher/i);
  });
});

// Baked on main (beb3f083b) at 15 guests, before the default moved: a saved
// plan that holds an explicit butcher tier keeps its money exactly. The Costco
// column was re-baked 12/5/2026 when the owner re-based Costco on each line's
// own price (costcoPricesEachLineFromItsOwnPrice.test.js); butcher is main's.
// The table is data, in __fixtures__/explicitTierTotalsOnMain.json.
import EXPLICIT_ON_MAIN from '../__fixtures__/explicitTierTotalsOnMain.json';

describe("an explicitly saved tier is preserved", () => {
  test("butcher and Costco plans keep their tier and their totals, every playbook", () => {
    const moved = [];
    for (const pb of ALL_PLAYBOOKS) {
      const want = EXPLICIT_ON_MAIN[pb.type];
      expect(want).toBeTruthy();
      for (const tier of ["butcher", "costco"]) {
        // Owner 2.4 (12/31/2026): a graduation pours nothing unless she says the adults drink; ask for what main poured.
        const said = pb.type === 'Graduation' ? { foodChoices: { alcohol: 'Beer + wine for adults' } } : {};
        const plan = playbookFoodPlan(ev(pb.type, { sourcing: tier, ...said }));
        expect(plan.sourcing).toBe(tier);
        if (plan.foodLow !== want[tier][0] || plan.foodHigh !== want[tier][1]) {
          moved.push(`${pb.type} ${tier}: ${want[tier].join("-")} -> ${plan.foodLow}-${plan.foodHigh}`);
        }
      }
    }
    expect(moved).toEqual([]);
  });

  test("the price base stays butcher, apart from the default choice", () => {
    expect(PRICE_BASE_TIER).toBe("butcher");
    expect(SOURCING_TIERS.find((t) => t.id === PRICE_BASE_TIER).factor).toBe(1);
  });
});

describe("the grocery factor is the measured number, and its record says so", () => {
  const mid = ([lo, hi]) => (lo + hi) / 2;
  const rows = comparableRows("grocery");
  const measured = rows.map((p) => mid(p.grocery) / mid(p.butcher)).reduce((a, b) => a + b, 0) / rows.length;
  const shipped = SOURCING_TIERS.find((t) => t.id === "grocery").factor;

  test("shipped grocery factor = mean per-item ratio from the canonical table, to 3 places", () => {
    expect(shipped).toBe(Math.round(measured * 1000) / 1000);
  });

  test("the provenance claim states the shipped number and no other grocery number", () => {
    const text = [SOURCING_TIERS_PROVENANCE.claim, SOURCING_TIERS_PROVENANCE.appliesTo].join(" ");
    expect(text).toContain(`grocery ${shipped}`);
    expect(SOURCING_TIERS_PROVENANCE.claim).toContain(String(shipped));
    expect(text).not.toMatch(/grocery 1\.18|1\.18x/);
  });

  test("the record cites the table's own URLs, each registered", () => {
    const tableUrls = new Set(rows.flatMap((p) => p.sources));
    expect(SOURCING_TIERS_PROVENANCE.sources.length).toBeGreaterThan(0);
    // 12/5/2026: the Costco factors cite three store comparisons of their own
    // (costcoPricesEachLineFromItsOwnPrice.test.js). Every other source is a
    // page of the table.
    const COSTCO_IDS = ["costco-wral-2026", "costco-cr-supermarketnews-2026", "costco-checkbook-2025"];
    const cited = new Set();
    for (const id of SOURCING_TIERS_PROVENANCE.sources) {
      expect(MONEY_SOURCES[id]).toBeTruthy();
      if (COSTCO_IDS.includes(id)) continue;
      expect(tableUrls.has(MONEY_SOURCES[id].url)).toBe(true);
      cited.add(MONEY_SOURCES[id].url);
    }
    // every URL the derivation reads is cited
    expect([...tableUrls].filter((u) => !cited.has(u))).toEqual([]);
    expect(CANONICAL_PROTEIN_PRICES.length).toBeGreaterThan(rows.length - 1);
  });
});
