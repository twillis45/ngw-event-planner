// ONE WORD: LATE (owner 12/15/2026: "N late" is the app's one word; "Overdue" and "Past due" were missed, owner report 12/29/2026).
// Reads every string and JSX text in the host shell and the engines it prints from; a lone lowercase token in a string value is data
// (status 'overdue'), not words on screen, and so is an object's key. NOT_HOST is shrink-only: the admin console's own pages, a
// fixtures file and the sample plans' made-up vendor notes, which read as something a person typed.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { parse } from '@babel/parser';

const ROOT = path.join(__dirname, '..', '..');
const ROOTS = ['hostv2/src', 'src/lib', 'src/guestsKit', 'src/data'];
const NOT_HOST = ['src/lib/knowledge/', 'src/data/sampleEventsExtra.js', 'src/lib/vendorAccountability/fixtures.js'];
const RE = /over-?due|past[ -]due/i;

const filesUnder = (d) => fs.readdirSync(path.join(ROOT, d), { withFileTypes: true }).flatMap((e) => {
  const p = d + '/' + e.name;
  if (e.isDirectory()) return /__tests__|node_modules/.test(e.name) ? [] : filesUnder(p);
  return /\.(jsx?|mjs|json)$/.test(e.name) && !/\.test\./.test(e.name) ? [p] : [];
});
const wordsIn = (file) => {
  const src = fs.readFileSync(path.join(ROOT, file), 'utf8');
  if (!RE.test(src)) return [];
  if (file.endsWith('.json')) return src.split('\n').filter((l) => RE.test(l)).map((l) => file + ': ' + l.trim().slice(0, 100));
  const out = [];
  const visit = (n) => {
    if (!n || typeof n.type !== 'string') return;
    const v = n.type === 'StringLiteral' || n.type === 'JSXText' ? n.value : n.type === 'TemplateElement' ? n.value.cooked : null;
    // The lone-token skip is for string VALUES only: JSX text is on screen whatever it looks like (<span>overdue</span>).
    if (v != null && RE.test(v) && (n.type === 'JSXText' || !/^\s*[a-z_:.-]+\s*$/.test(v))) out.push(file + ':' + n.loc.start.line + ': ' + v.trim().slice(0, 100));
    for (const k of Object.keys(n)) {
      if (k === 'key' && n.type === 'ObjectProperty') continue;
      const c = n[k];
      if (Array.isArray(c)) c.forEach(visit); else if (c && typeof c.type === 'string') visit(c);
    }
  };
  visit(parse(src, { sourceType: 'module', plugins: ['jsx'] }).program);
  return out;
};

describe('lateness has one word', () => {
  it('no host screen says Overdue or Past due', () => {
    const files = ROOTS.flatMap(filesUnder).filter((f) => !NOT_HOST.some((x) => f.startsWith(x)));
    expect(files.length).toBeGreaterThan(200);
    expect(files.flatMap(wordsIn)).toEqual([]);
  });
  it('each exception still needs to be one', () => {
    for (const x of NOT_HOST) {
      const files = x.endsWith('/') ? filesUnder(x.slice(0, -1)) : [x];
      expect(files.flatMap(wordsIn).length).toBeGreaterThan(0);
    }
  });
});
