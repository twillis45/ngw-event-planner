// A step handed to someone else must not keep the PREVIOUS person's guestId (review HP M1): guestId beats the name, so the old
// id would send the new helper's link and email to the old person. ONE writer sets an owner (lib/partOwners.withOwner); a ratchet
// fails any other place that spreads a row and sets `owner:`.
import { describe, it, expect } from 'vitest';
import { parse } from '@babel/parser';
import fs from 'node:fs';
import path from 'node:path';
import { withOwner, handOffPart } from '../../src/lib/partOwners.js';
import { playbookChecklist } from '../../src/lib/playbooks/index.js';
import { deriveHelperResponsibilities } from '../../src/lib/helperResponsibility.js';

const guests = [{ id: 'g-jordan', name: 'Jordan Avery', rsvp: 'Yes' }, { id: 'g-priya', name: 'Priya Nair', rsvp: 'Yes' }];
const row = { id: 't1', task: 'Pick up the ice', owner: 'Jordan Avery', guestId: 'g-jordan', done: false, week: 'Week of' };

describe('reassigning a step', () => {
  it('withOwner sets the owner, drops guestId and keeps every other field', () => {
    const r = withOwner(row, 'Priya Nair');
    expect(r.owner).toBe('Priya Nair'); expect('guestId' in r).toBe(false);
    expect(r.task).toBe(row.task); expect(r.id).toBe('t1');
  });
  it('the helper then resolves to the NEW person, not the old id', () => {
    const e = { id: 'x', guests, timeline: [withOwner(row, 'Priya Nair')] };
    expect(deriveHelperResponsibilities(e).helpers[0].guestId).toBe('g-priya');
  });
  it('handing a part off (handOffPart) drops the old guestId on every row it reassigns', () => {
    const base = { id: 'c1', name: 'Test Cookout', type: 'Cookout', playbook: 'theCookout', date: '2026-12-12', guestEstimate: 12, guestCount: 12, guests };
    const ev = { ...base, timeline: (playbookChecklist(base) || []).map((r) => ({ id: r.id, task: r.task, owner: 'Jordan Avery', guestId: 'g-jordan', done: false })) };
    const h = handOffPart(ev, 'food', 'Priya Nair');
    expect(h.count).toBeGreaterThan(0);
    const moved = h.timeline.filter((r) => r.owner === 'Priya Nair');
    expect(moved.length).toBe(h.count);
    for (const r of moved) expect(r.guestId).toBeUndefined();
  });
});

// The detector PARSES the file (@babel/parser, already in the repo through CRA/vite; no new dependency), so strings, comments and JSX text
// cannot hide code, and the shape is the syntax's, not a regex's: an object literal that has a spread AND a property named owner
// (`owner: x`, `owner,`, `"owner": x`, however much sits between them), or an assignment to `<anything>.owner`.
// Counted per file. A file that does not parse fails the test, loudly, rather than being skipped.
const ownerWrites = (text, file = 'source') => {
  const ast = parse(text, { sourceType: 'unambiguous', errorRecovery: false, plugins: ['jsx'] });
  let n = 0;
  const keyIsOwner = (k, computed) => (!computed && k.type === 'Identifier' && k.name === 'owner') || (k.type === 'StringLiteral' && k.value === 'owner');
  // OPTIONAL FIELDS: `...(c ? { a } : {})`, `...(c ? { a } : null)`, `...(c && { a })` and `...{ a }` add fields to a NEW row and copy no row, as long as no
  // branch itself spreads something (`...(c ? { ...t } : {})` is a row copy). Their branches still count when they name owner.
  const branches = (a) => {
    if (!a) return null;
    if (a.type === 'ObjectExpression') return [a];
    if (a.type === 'ConditionalExpression') { const bs = [a.consequent, a.alternate].filter((x) => x.type !== 'NullLiteral'); return bs.every((x) => x.type === 'ObjectExpression') ? bs : null; }
    if (a.type === 'LogicalExpression' && a.operator === '&&' && a.right.type === 'ObjectExpression') return [a.right];
    return null;
  };
  const optional = (a) => { const bs = branches(a); return !!bs && bs.every((o) => o.properties.every((p) => p.type !== 'SpreadElement' || optional(p.argument))); };
  const names = (o) => o.properties.some((p) => ((p.type === 'ObjectProperty' || p.type === 'ObjectMethod') && keyIsOwner(p.key, p.computed))
    || (p.type === 'SpreadElement' && optional(p.argument) && branches(p.argument).some(names)));
  const walk = (node) => {
    if (!node || typeof node.type !== 'string') return;
    if (node.type === 'ObjectExpression') {
      if (node.properties.some((p) => p.type === 'SpreadElement' && !optional(p.argument)) && names(node)) n += 1;
    }
    // Object.assign(target, ...sources): an owner in a literal source, with any other argument that is not itself a plain literal (a row).
    if (node.type === 'CallExpression' && node.callee.type === 'MemberExpression' && node.callee.object.name === 'Object' && node.callee.property.name === 'assign') {
      const withOwner = node.arguments.some((x) => x.type === 'ObjectExpression' && names(x));
      if (withOwner && node.arguments.some((x) => x.type !== 'ObjectExpression' || x.properties.some((p) => p.type === 'SpreadElement' && !optional(p.argument)))) n += 1;
    }
    if (node.type === 'AssignmentExpression' && node.left.type === 'MemberExpression' && keyIsOwner(node.left.property, node.left.computed)) n += 1;
    for (const k of Object.keys(node)) {
      const v = node[k];
      if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === 'object') walk(v);
    }
  };
  try { walk(ast.program); } catch (e) { throw new Error(`${file}: ${e.message}`); }
  return n;
};

describe('ratchet detector', () => {
  it('catches every spread shape, shorthand and assignment', () => {
    for (const src of ['x.map(t => ({ ...t, owner: who }))', 'x.map(t => ({ ...t, done: false, owner: who }))', '({ ...t,\n  done: false,\n  owner })', 'row.owner = who;', 'row["owner"] = who;', '({ ...(c ? t : u), owner: who })', '({ ...(c ? { ...t } : {}), owner })', '({ ...t, ...(c && { owner: who }) })', '({ ...t, ...{ owner: who } })', 'Object.assign(t, { owner: who })', 'Object.assign({}, t, { owner })', '({ ...t, ...(c ? { owner: who } : {}) })', '({ ...t, ...(c ? { a: 1 } : { owner }) })', '({ ...t, ...(c ? { "owner": who } : null) })', '({ ...t, note: 1, owner: who, done: 2 })',
      '({ ...t, meta: { a: 1 }, owner: who })', '({ ...(t || {}), owner: who })', '({ ...t, "owner": who })',
      '<input accept="image/*" />;\nx.map(t => ({ ...t, owner: who }))'])
      expect(ownerWrites(src), src).toBeGreaterThan(0);
  });
  it('lets reads, comments and other objects through', () => {
    for (const src of ['const o = t.owner === who;', '// { ...t, owner: who }', '({ ...t, ownerName: who })', '({ id, owner: who, ...(x ? { guestId: 1 } : {}) })', '({ id, ...(c && { a: 1 }) })', 'Object.assign({ owner: a }, { b: 1 })', '({ id, owner, ...{ a: 1 } })', '({ id, owner: who, ...(x ? { guestId: 1 } : null) })', 'x = { owner: who }', 'if (a.owner == b) {}'])
      expect(ownerWrites(src), src).toBe(0);
  });
});

describe('ratchet: one writer of a step\'s owner', () => {
  const ROOTS = ['../src', '../../src/lib', '../../src/plan', '../../src/App.js'];
  // OWNED, shrink-only exceptions (standard 8): every entry has an id, a named owner and an expiry. Adding an entry, or raising n, needs the owner
  // (Todd Willis). The expiry is the 12/22 waiver's end date: past it the test fails until the entry is fixed away or re-ruled by the owner.
  const KNOWN = {
    'lib/knowledge/governedOwnership.js': { id: 'HP-OWNER-1', owner: 'Todd Willis', expires: '2027-01-15', n: 3, why: 'the owner of a governed DATA FIELD (e.g. sourcingPrices), not a step row' },
    'src/App.js': { id: 'HP-OWNER-2', owner: 'Todd Willis', expires: '2027-01-15', n: 1, why: 'FROZEN legacy shell: onReassignDecision keeps the old guestId. OWNER RULING NEEDED: unfreeze for a data-loss-class fix, or leave (review HP2 F1)' },
  };
  it('every exception is owned: id, named owner, an expiry not yet passed', () => {
    for (const [file, e] of Object.entries(KNOWN)) {
      expect(e.id, file).toMatch(/^HP-OWNER-\d+$/);
      expect(e.owner, file).toBe('Todd Willis');
      expect(Date.parse(e.expires) >= Date.now(), `${file} expired ${e.expires}`).toBe(true);
    }
  });
  const walk = (d) => (fs.statSync(d).isFile() ? [d] : fs.readdirSync(d, { withFileTypes: true }).flatMap((f) => f.isDirectory() ? (f.name === '__tests__' ? [] : walk(path.join(d, f.name))) : /\.(js|jsx|mjs)$/.test(f.name) ? [path.join(d, f.name)] : []));
  it('no file but partOwners.js writes a step owner, beyond the listed exceptions', () => {
    const found = {};
    for (const r of ROOTS) for (const f of walk(new URL(r, import.meta.url).pathname)) {
      if (f.endsWith('lib/partOwners.js')) continue;
      const n = ownerWrites(fs.readFileSync(f, 'utf8'), f);
      if (n) found[f] = n;
    }
    const seen = {};
    for (const [f, n] of Object.entries(found)) {
      const k = Object.keys(KNOWN).find((x) => f.endsWith(x));
      seen[k || f] = n;
    }
    const want = Object.fromEntries(Object.entries(KNOWN).map(([k, v]) => [k, v.n]));
    expect(seen).toEqual(want);   // a new writer fails; a fixed exception must be removed from KNOWN in the same commit
  });
});
