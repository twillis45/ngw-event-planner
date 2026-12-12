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
const EXPLICIT_ON_MAIN = {
  "Dinner Party": { butcher: [290,815], costco: [265,745] },
  "Birthday": { butcher: [340,760], costco: [325,725] },
  "Baby Shower": { butcher: [115,480], costco: [100,430] },
  "Get-Together": { butcher: [90,190], costco: [80,170] },
  "Graduation": { butcher: [210,550], costco: [190,495] },
  "Watch Party": { butcher: [100,215], costco: [95,205] },
  "Game Night": { butcher: [185,405], costco: [165,365] },
  "Housewarming": { butcher: [265,590], costco: [240,530] },
  "Bridal Shower": { butcher: [200,640], costco: [180,575] },
  "Gender Reveal": { butcher: [180,490], costco: [160,445] },
  "Engagement Party": { butcher: [355,980], costco: [325,895] },
  "Anniversary": { butcher: [325,975], costco: [300,890] },
  "Holiday Party": { butcher: [465,1330], costco: [430,1235] },
  "Sweet 16": { butcher: [210,525], costco: [205,510] },
  "Retirement Party": { butcher: [410,1155], costco: [390,1100] },
  "Reunion": { butcher: [70,155], costco: [65,140] },
  "Bachelorette Party": { butcher: [190,540], costco: [175,485] },
  "Bachelor Party": { butcher: [285,700], costco: [260,630] },
  "Vow Renewal": { butcher: [490,1265], costco: [475,1220] },
  "The Cookout": { butcher: [240,540], costco: [200,455] },
  "Fish Fry": { butcher: [85,220], costco: [75,195] },
  "Card Party": { butcher: [225,495], costco: [200,445] },
  "Sunday Dinner": { butcher: [35,75], costco: [35,70] },
  "Day Party": { butcher: [215,590], costco: [195,530] },
  "Juneteenth Cookout": { butcher: [245,625], costco: [215,535] },
  "Crab Feast": { butcher: [305,1280], costco: [275,1150] },
  "Crawfish Boil": { butcher: [295,730], costco: [270,660] },
  "Low Country Boil": { butcher: [160,335], costco: [145,305] },
  "Pupusa Gathering": { butcher: [120,300], costco: [110,270] },
  "Ethiopian Coffee Ceremony": { butcher: [120,275], costco: [110,250] },
  "Wedding": { butcher: [1295,4485], costco: [1270,4410] },
  "Elopement": { butcher: [420,1980], costco: [375,1780] },
  "Quinceañera": { butcher: [550,1480], costco: [495,1335] },
  "Surprise Proposal": { butcher: [50,160], costco: [45,145] },
  "Repast": { butcher: [20,60], costco: [20,50] },
  "Kwanzaa Gathering": { butcher: [60,200], costco: [60,190] },
  "Board Meeting": { butcher: [240,675], costco: [215,610] },
  "Conference": { butcher: [40,150], costco: [35,135] },
  "Team Retreat": { butcher: [130,530], costco: [120,475] },
  "Client Dinner": { butcher: [25,90], costco: [25,80] },
  "Fundraiser / Gala": { butcher: [60,225], costco: [50,205] },
  "Thanksgiving Hosting": { butcher: [130,255], costco: [120,240] },
  "Friendsgiving": { butcher: [75,160], costco: [70,150] },
  "Brunch": { butcher: [130,305], costco: [115,275] }, // measured 12/12/2026
  "Halloween Party": { butcher: [75,235], costco: [65,210] },
  "New Year's Eve Party": { butcher: [225,645], costco: [205,580] },
  "PTA / Booster Fundraiser": { butcher: [20,50], costco: [15,45] },
  "Group Trip": { butcher: [0,0], costco: [0,0] },
  "Couples Trip": { butcher: [0,0], costco: [0,0] },
};

describe("an explicitly saved tier is preserved", () => {
  test("butcher and Costco plans keep their tier and their totals, every playbook", () => {
    const moved = [];
    for (const pb of ALL_PLAYBOOKS) {
      const want = EXPLICIT_ON_MAIN[pb.type];
      expect(want).toBeTruthy();
      for (const tier of ["butcher", "costco"]) {
        const plan = playbookFoodPlan(ev(pb.type, { sourcing: tier }));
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
