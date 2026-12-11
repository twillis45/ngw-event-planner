// People you're hiring, the leftovers (owner 12/10, HR workflow): one Back link, DIY is covered, the ⋯ suggestions go to
// HR11, and one role mapping. Source-text tests, node:test (run: node --test hostv2/test/hrLeftoversOneBackDiyRoleMap.test.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const read = (rel) => fs.readFileSync(path.join(here, '..', '..', rel), 'utf8');
const PAGE = read('hostv2/src/VendorsPartPage.jsx');
const VIEWS = read('hostv2/src/NeuHiring.jsx');
const KIT = read('hostv2/src/PartsKitV2.jsx');
const SHELL = read('hostv2/src/HostShellV2.jsx');
const PATHS = read('src/lib/partPaths.js');
const PLAN = read('src/lib/vendorPlan.js');

test('one Back link: the shell navbar Back is the only one, and it is handed the inner view', () => {
  assert.ok(!VIEWS.includes('data-hr-back'), 'the page draws no Back of its own');
  assert.ok(!/<Back\b/.test(VIEWS));
  assert.ok(KIT.includes('data-part-back'));
  assert.ok(KIT.includes('setInnerBack={setInner}'));
  assert.ok(PAGE.includes('setInnerBack(innerView === \'roles\' ? null : { label: VENDORS_TITLE'));
});

test('a DIY role is covered, and the strip and hero say so in words', () => {
  assert.ok(PATHS.includes('diyRoles'));
  assert.ok(/done: \(s\) => \(s\.total > 0 \|\| \(s\.diyRoles \|\| \[\]\)\.length > 0\)/.test(PATHS));
  assert.ok(PAGE.includes('roleCover'));
  assert.ok(PAGE.includes('<HiringStrip path={path} cover={cover}'));
  assert.ok(PAGE.includes("' covered'"));
  assert.ok(VIEWS.includes('data-hr-diy-note'));
  // the engine's own skip stays (partPaths' toBook reads it through the raiser)
  assert.ok(read('src/lib/surfaceRegistry.js').includes('event.vendorDiy[row.category]'));
});

test('the ⋯ suggestions row opens the new suggestions view, not the old sheet', () => {
  assert.ok(PAGE.includes("go: neu ? () => setNeuView('suggest') : (a.vendorsSuggest || a.vendors)"));
});

test('one role mapping: buildVendorPlan and the sheet both read vendorFitsRole', () => {
  assert.ok(PLAN.includes('export function vendorFitsRole'));
  assert.ok(PLAN.includes('vendorFitsRole(v && v.category, cat.category)'));
  assert.ok(SHELL.includes('vendorFitsRole(v.category, c.category)'));
  assert.ok(!SHELL.includes('na === nb && na !== \'other\''), 'no second copy of the matcher in the shell');
});

test('hero and strip read one count; filled suggestion roles have no Add; the saved line is ink with a light', () => {
  assert.ok(PATHS.includes('roleCover'));
  assert.ok(PAGE.includes("' of ' + cover.roles + ' covered'"));
  assert.ok(VIEWS.includes('{!r.filled && <button'));
  assert.ok(PAGE.includes('(x.filled - y.filled)'));
  const css = read('hostv2/src/neu-hiring.css');
  assert.ok(css.includes('p.done[data-done]{ color:var(--neu-c-ink)'));
});
