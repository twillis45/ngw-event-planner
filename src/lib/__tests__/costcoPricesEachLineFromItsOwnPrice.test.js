// COSTCO PRICES EACH LINE FROM ITS OWN WRITTEN PRICE (owner ruling, 12/5/2026).
//
// The Costco tier used to read a generic per-pound table by keyword, and the
// keyword was often the wrong food: The Cookout's collard greens ("+ smoked
// turkey/ham hock") were priced as a turkey, Holiday Party's carved buffet tray
// as a raw turkey at $1.50-3 a pound against its own $6-16, and Dinner Party's
// beef short rib as ground beef at $3-6 against its own $8-18. It also applied
// 0.85 to every other protein line.
//
// Now a Costco line is its own written band times a measured factor: meat 1.00
// (WRAL, February 2026: Kirkland chicken $2.99 against Harris Teeter's $2.99,
// beef $5.79 against $5.99), everything else 0.90 (Consumer Reports via
// Supermarket News, 21.4% under Walmart; Consumers' Checkbook, 6-9% under WinCo
// and Walmart). A line's own authored Costco band (`sourcingPrices.costco`)
// still wins: that is the line's own written Costco price. The same rule prices
// the per-row Costco button and the Sourcing card.
import { ALL_PLAYBOOKS, playbookFoodPlan } from "../playbooks";
import { COSTCO_FACTORS, costcoFactor, SOURCING_TIERS_PROVENANCE } from "../sourcing";
import { MONEY_SOURCES } from "../budgetEstimator/moneyProvenance";

const future = (() => { const d = new Date("2026-01-01T00:00:00"); d.setDate(d.getDate() + 40); return d.toISOString().slice(0, 10); })();
const ev = (type, extra = {}) => ({ id: "e", type, date: future, guestCount: 15, guestEstimate: 15, ...extra });
const authored = (type, id) => ALL_PLAYBOOKS.find((p) => p.type === type).purchases.find((p) => p.id === id);
const line = (plan, id) => plan.list.find((i) => i.id === id);
const per = (l) => [l.perUnitLow, l.perUnitHigh];
const times = (range, f) => range.map((v) => Math.round(v * f * 100) / 100);

describe("on the Costco tier a line is its own written price times a measured factor", () => {
  test("the factors: meat 1.00, everything else 0.90", () => {
    expect(COSTCO_FACTORS).toEqual({ meat: 1.0, other: 0.9 });
    expect(costcoFactor("Chicken (legs/thighs/quarters)")).toBe(1.0);
    expect(costcoFactor("Beef short rib (or salmon / mushroom wellington for veg)")).toBe(1.0);
    expect(costcoFactor("Collard greens (+ smoked turkey/ham hock)")).toBe(0.9);
    expect(costcoFactor("Steamed shrimp (Old Bay)")).toBe(0.9);
  });

  test("The Cookout's collard greens: their own price x 0.90, not a turkey", () => {
    const own = authored("The Cookout", "p_greens").unitCostRange;
    const greens = line(playbookFoodPlan(ev("The Cookout", { sourcing: "costco" })), "p_greens");
    expect(per(greens)).toEqual(times(own, 0.9));
  });

  test("Sunday Dinner's chicken: exactly its own price", () => {
    const own = authored("Sunday Dinner", "p_chicken").unitCostRange;
    const chicken = line(playbookFoodPlan(ev("Sunday Dinner", { sourcing: "costco" })), "p_chicken");
    expect(per(chicken)).toEqual(own);
  });

  test.each([
    ["Holiday Party", "p_buffet_alt"],
    ["Dinner Party", "p_protein"],
  ])("%s %s (meat): its own price, not the table's", (type, id) => {
    const own = authored(type, id).unitCostRange;
    expect(per(line(playbookFoodPlan(ev(type, { sourcing: "costco" })), id))).toEqual(own);
  });

  test("seafood is not meat: Crab Feast's shrimp is its own price x 0.90", () => {
    const own = authored("Crab Feast", "p_shrimp").unitCostRange;
    expect(per(line(playbookFoodPlan(ev("Crab Feast", { sourcing: "costco" })), "p_shrimp"))).toEqual(times(own, 0.9));
  });

  test("a line's own authored Costco band still wins (The Cookout's ribs)", () => {
    const ribs = authored("The Cookout", "p_ribs");
    expect(per(line(playbookFoodPlan(ev("The Cookout", { sourcing: "costco" })), "p_ribs"))).toEqual(ribs.sourcingPrices.costco);
  });
});

describe("the per-row Costco button prices the row the same way", () => {
  test("greens and chicken picked at Costco on a grocery plan", () => {
    const greens = line(playbookFoodPlan(ev("The Cookout", { foodWhere: { p_greens: "Costco" } })), "p_greens");
    expect(per(greens)).toEqual(times(authored("The Cookout", "p_greens").unitCostRange, 0.9));
    const chicken = line(playbookFoodPlan(ev("Sunday Dinner", { foodWhere: { p_chicken: "Costco" } })), "p_chicken");
    expect(per(chicken)).toEqual(authored("Sunday Dinner", "p_chicken").unitCostRange);
  });
});

describe("the Sourcing card quotes what the plan charges", () => {
  test("Dinner Party's short rib: the Costco card equals the butcher card (meat 1.00)", () => {
    const card = playbookFoodPlan(ev("Dinner Party")).sourcingKey.byTier;
    expect(card.costco).toBe(card.butcher);
  });
  test("Thanksgiving's turkey is grocery-priced: the grocery card equals the butcher card", () => {
    const card = playbookFoodPlan(ev("Thanksgiving Hosting")).sourcingKey.byTier;
    expect(card.grocery).toBe(card.butcher);
  });
});

describe("the Costco factors name their sources and stay an estimate", () => {
  const IDS = ["costco-wral-2026", "costco-cr-supermarketnews-2026", "costco-checkbook-2025"];
  test("three registered sources, cited by the tiers record", () => {
    for (const id of IDS) {
      expect(MONEY_SOURCES[id]).toBeTruthy();
      expect(MONEY_SOURCES[id].url).toMatch(/^https:\/\//);
      expect(SOURCING_TIERS_PROVENANCE.sources).toContain(id);
    }
    expect(SOURCING_TIERS_PROVENANCE.tier).toBe("estimate");
  });
  test("the record states both factors and that the membership fee is left out", () => {
    const text = `${SOURCING_TIERS_PROVENANCE.claim} ${SOURCING_TIERS_PROVENANCE.note}`;
    expect(text).toMatch(/meat 1\.00/);
    expect(text).toMatch(/0\.90/);
    expect(text).not.toMatch(/0\.85x/);
    expect(text).toMatch(/membership fee/i);
  });
});
