// ─── NO WAIT IN e2e/ PASSES BY NOT WAITING (12/4/2026) ───────────────────────
// Why: e2e/vacuousWaits.mjs. The scanner is checked against known shapes
// first, so an empty sweep means "none found", not "the scanner saw nothing".
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from '@babel/parser';
import { vacuousWaitsIn, waitForFunctionCount } from '../e2e/vacuousWaits.mjs';

const e2e = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'e2e');
const sources = fs.readdirSync(e2e).filter((f) => f.endsWith('.mjs'))
  .map((f) => [f, fs.readFileSync(path.join(e2e, f), 'utf8')]);

const why = (code) => vacuousWaitsIn(code).map((f) => f.why);

describe('the scanner (premise)', () => {
  it('flags an async predicate', () => {
    expect(why('await page.waitForFunction(async () => (await caches.keys()).length > 3);')).toEqual(['predicate is async']);
  });
  it('flags a plain predicate that returns a Promise', () => {
    expect(why('await page.waitForFunction(() => navigator.serviceWorker.getRegistration());')).toEqual(['predicate returns a Promise']);
    expect(why('await page.waitForFunction(() => { return fetch("/x").then((r) => r.ok); });')).toEqual(['predicate returns a Promise']);
    expect(why('await page.waitForFunction(() => navigator.serviceWorker.ready);')).toEqual(['predicate returns a Promise']);
  });
  it('follows a predicate named in the same file', () => {
    expect(why('const ready = async () => !!window.x;\nawait page.waitForFunction(ready);')).toEqual(['predicate is async']);
    expect(why('await page.waitForFunction(fromElsewhere);')).toEqual(['predicate `fromElsewhere` is not a function defined in this file']);
  });
  it('flags an async string predicate', () => {
    expect(why('await page.waitForFunction("(async () => false)()");')).toEqual(['string predicate is async']);
  });
  it('passes a synchronous predicate, including ones that read like Promise methods', () => {
    expect(why('await page.waitForFunction(() => document.querySelectorAll("li").length > 2);')).toEqual([]);
    expect(why('await page.waitForFunction(() => /ok/.test(document.body.innerText.match(/x/)));')).toEqual([]);
    expect(why('await page.waitForFunction((n) => Object.keys(window.s || {}).length === n, 3);')).toEqual([]);
    expect(why('await page.waitForFunction(() => { const f = async () => 1; return !!window.y; });')).toEqual([]);
  });
});

describe('the sweep over e2e/', () => {
  it('reads every waitForFunction in e2e/', () => {
    expect(sources.reduce((n, [, c]) => n + waitForFunctionCount(c), 0)).toBeGreaterThan(50);
  });
  it('finds no waitForFunction whose predicate is async or returns a Promise (use untilInPage)', () => {
    const found = sources.flatMap(([f, c]) => vacuousWaitsIn(c).map((v) => `${f}:${v.line} ${v.why}`));
    expect(found).toEqual([]);
  });
});

// A `[scope]` skip claims the project decided it (skipReasons.mjs). A condition
// that reads the page or awaits anything is not the project deciding.
describe('a [scope] skip is decided before the page is read', () => {
  const READS_PAGE = /\bawait\b|\.count\(|\.evaluate\(|\.isVisible\(|\.textContent\(|innerText|\.locator\(/;
  it('the check sees a page read in a [scope] condition (premise)', () => {
    expect(scopeSkipsReadingThePage('test.skip(!(await bar.count()), "[scope] x");')).toEqual([1]);
    expect(scopeSkipsReadingThePage('test.skip(!(await bar.count()), "fewer than 6");\ntest.skip(w < 9, "[scope] y");')).toEqual([]);
  });
  it('reads no page and awaits nothing in its condition', () => {
    const found = sources.flatMap(([f, c]) => scopeSkipsReadingThePage(c).map((l) => `${f}:${l}`));
    expect(found).toEqual([]);
  });

  // Lines of test.skip calls whose description starts with [scope] and whose
  // condition reads the page or awaits.
  function scopeSkipsReadingThePage(code) {
    const ast = parse(code, { sourceType: 'module', plugins: ['jsx'], errorRecovery: true });
    const out = [];
    const walk = (n) => {
      if (!n || typeof n !== 'object') return;
      if (n.type === 'CallExpression' && n.callee.type === 'MemberExpression'
        && n.callee.object.name === 'test' && n.callee.property.name === 'skip' && n.arguments.length >= 2) {
        const d = n.arguments[n.arguments.length - 1];
        const text = d.type === 'StringLiteral' ? d.value : d.type === 'TemplateLiteral' ? d.quasis[0].value.cooked : '';
        if (text.startsWith('[scope] ') && READS_PAGE.test(code.slice(n.arguments[0].start, n.arguments[0].end))) out.push(n.loc.start.line);
      }
      for (const k of Object.keys(n)) {
        if (k === 'loc' || k === 'start' || k === 'end') continue;
        const v = n[k];
        if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v.type === 'string') walk(v);
      }
    };
    walk(ast.program);
    return out;
  }
});
