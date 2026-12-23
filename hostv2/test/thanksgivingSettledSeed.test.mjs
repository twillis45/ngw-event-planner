// ─── ONE SOURCE FOR "A THANKSGIVING WITH EVERY CALL ANSWERED" (12/23/2026) ──
// Ten specs each hand-copied the same ALL_SET answers. When Thanksgiving began asking diets_table (owner 12/13/2026) the
// copies did not follow, and three specs that mean "every choice is settled" saw one call still open (measured 12/23 at 45b5363ac,
// mobile: everyFoodDoorAsksTheRule x2, oneFoodPageNoTabs x2, oneRecordForWhoBrings x3 red on "1 to decide").
// The answers now live in hostv2/e2e/thanksgivingSettled.mjs. This keeps it so:
//   1. every decision the playbook asks has an answer there, and that answer is one of its options (a new question fails HERE, once);
//   2. no spec seeds most of the settled answers itself, under any variable name (ALL_SET, ANSWERS, an inline foodChoices): it calls
//      thanksgivingSettled([...]) and names the calls it leaves open. A spec that picks DIFFERENT answers on purpose (a buffet, a
//      diet, a smoked turkey) matches fewer than all-but-two of the settled ones and is not touched.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import thanksgivingHosting from '@app/lib/playbooks/data/thanksgivingHosting.js';
import { THANKSGIVING_SETTLED, thanksgivingSettled } from '../e2e/thanksgivingSettled.mjs';

const E2E = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'e2e');
const specs = readdirSync(E2E).filter((f) => f.endsWith('.spec.mjs'));

describe('every Thanksgiving call has one settled answer, in one place', () => {
  it('answers every decision the playbook asks, with one of its options', () => {
    for (const d of thanksgivingHosting.decisions) {
      expect(THANKSGIVING_SETTLED, `the settled seed has no answer for "${d.id}"`).toHaveProperty(d.id);
      expect(d.options, `"${THANKSGIVING_SETTLED[d.id]}" is not an option of "${d.id}"`).toContain(THANKSGIVING_SETTLED[d.id]);
    }
    expect(Object.keys(THANKSGIVING_SETTLED).sort()).toEqual(thanksgivingHosting.decisions.map((d) => d.id).sort());
  });
  it('leaves a named call open when a spec asks, and only that call', () => {
    const open = thanksgivingSettled(['drinks']);
    expect(open).not.toHaveProperty('drinks');
    expect(Object.keys(open).length).toBe(Object.keys(THANKSGIVING_SETTLED).length - 1);
  });
  it('no spec keeps a hand copy of the settled answers', () => {
    // A copy matches all but the few calls it leaves open (the 13 copies found left out at most two). The specs that pick a different
    // hosting_model, turkey_method or dietary_table on purpose still share the 4 plain calls (service_style, serve_time, overnight_guests, drinks).
    const MOST = Object.keys(THANKSGIVING_SETTLED).length - 2;
    const esc = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const copies = specs.filter((f) => {
      const src = readFileSync(path.join(E2E, f), 'utf8');
      const hits = Object.entries(THANKSGIVING_SETTLED).filter(([id, answer]) => new RegExp(`\\b${id}\\s*:\\s*['"]${esc(answer)}['"]`).test(src));
      return hits.length >= MOST;
    });
    expect(copies).toEqual([]);
  });
});
