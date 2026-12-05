// A LINE PRICED AT THE GROCERY STORE IS NOT MARKED UP TO THE GROCERY STORE
// (owner ruling, 12/5/2026: price bases per line, by source).
//
// The grocery tier is 1.064x the butcher base. That assumes the band on the
// line was written at a butcher. Thanksgiving's turkey was not: its floor is
// the American Farm Bureau's volunteer-shopper survey, $21.50 for a 16-lb
// frozen bird ($1.34/lb), a supermarket shelf price. Marking it up 6.4% to
// reach "grocery" charged the host a premium over the grocery price itself.
//
// So each protein line carries `priceBase`: the kind of store its cited
// sources are. A line is 'grocery' only when every source it cites is a
// grocery source (`storeKind: 'grocery'` on the cost-source record: the Farm
// Bureau survey, BLS average prices, USDA grocery feature reports, supermarket
// shelves and circulars). Anything else, including a mix, a warehouse club, a
// wholesale index, or no source at all, cannot be told and is 'butcher', which
// keeps the money it had.
//
// A host who explicitly picked butcher keeps main's money in all 47 playbooks:
// that is EXPLICIT_ON_MAIN in foodDefaultsToTheGroceryStore.test.js, which
// this change must leave green.
import { ALL_PLAYBOOKS, playbookFoodPlan } from "../playbooks";
import { isProteinItem } from "../sourcing";
import { COST_SOURCES } from "../knowledge/costProvenance";

const future = (() => { const d = new Date("2026-01-01T00:00:00"); d.setDate(d.getDate() + 40); return d.toISOString().slice(0, 10); })();
const ev = (type, extra = {}) => ({ id: "e", type, date: future, guestCount: 15, guestEstimate: 15, ...extra });

const STORE_KINDS = ["grocery", "butcher", "warehouse", "wholesale", "other"];
const proteinLines = () => {
  const out = [];
  for (const pb of ALL_PLAYBOOKS) {
    for (const p of pb.purchases || []) {
      if (p.category === "food" && isProteinItem(p.item)) out.push({ type: pb.type, p });
    }
  }
  return out;
};
const sourcesOf = (p) => (p.costProvenance && p.costProvenance.sources) || [];
const kindFromSources = (p) => {
  const s = sourcesOf(p);
  return s.length > 0 && s.every((id) => COST_SOURCES[id] && COST_SOURCES[id].storeKind === "grocery") ? "grocery" : "butcher";
};
// Lines tagged butcher because the kind cannot be told (their sources are not
// all butcher sources). A ratchet: this may fall as sources are re-read, and
// must not rise.
const MAX_UNTOLD_BUTCHER_LINES = 41;

describe("a turkey priced at the grocery store costs what the grocery store charges", () => {
  test.each(["Thanksgiving Hosting", "Friendsgiving"])("%s: the default plan's turkey is the Farm Bureau band, no premium", (type) => {
    const plan = playbookFoodPlan(ev(type));
    expect(plan.sourcing).toBe("grocery");
    const turkey = plan.list.find((i) => i.id === "p_turkey");
    expect([turkey.perUnitLow, turkey.perUnitHigh]).toEqual([1, 4]);
    // A host who picked grocery sees the same bird.
    const picked = playbookFoodPlan(ev(type, { sourcing: "grocery" })).list.find((i) => i.id === "p_turkey");
    expect([picked.low, picked.high]).toEqual([turkey.low, turkey.high]);
  });

  test("a butcher-based line on the default plan still carries the grocery ratio", () => {
    // Wings cite a wholesale market report: butcher-based, so 1.064x at grocery.
    const pb = ALL_PLAYBOOKS.find((x) => (x.purchases || []).some((p) => p.id === "p_wings"));
    const authored = pb.purchases.find((p) => p.id === "p_wings");
    expect(authored.priceBase).toBe("butcher");
    const wings = playbookFoodPlan(ev(pb.type)).list.find((i) => i.id === "p_wings");
    expect(wings.perUnitHigh).toBeCloseTo(authored.unitCostRange[1] * 1.064, 2);
  });
});

describe("every protein line's price base is the kind of store its sources are", () => {
  test("every cited source on a protein line names its kind of store", () => {
    const missing = new Set();
    for (const { p } of proteinLines()) {
      for (const id of sourcesOf(p)) {
        const s = COST_SOURCES[id];
        if (!s || !STORE_KINDS.includes(s.storeKind)) missing.add(id);
      }
    }
    expect([...missing]).toEqual([]);
  });

  test("every protein line has a tag, and the tag matches its sources", () => {
    const wrong = [];
    const lines = proteinLines();
    expect(lines.length).toBeGreaterThan(40);
    for (const { type, p } of lines) {
      if (p.priceBase !== kindFromSources(p)) wrong.push(`${type} ${p.id}: tagged ${p.priceBase}, sources say ${kindFromSources(p)}`);
    }
    expect(wrong).toEqual([]);
  });

  test("the lines tagged butcher only because the kind cannot be told do not grow", () => {
    const untold = proteinLines().filter(({ p }) => {
      const s = sourcesOf(p);
      return p.priceBase === "butcher" && !(s.length > 0 && s.every((id) => COST_SOURCES[id] && COST_SOURCES[id].storeKind === "butcher"));
    });
    expect(untold.length).toBeLessThanOrEqual(MAX_UNTOLD_BUTCHER_LINES);
  });
});
