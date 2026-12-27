// ONE PHONE BREAKPOINT (AUDIT-fixes-systematic row 4, 12/27/2026). The money rules stopped at 599px while the plate and margin rules stopped at
// 600px, so a 600px screen got half of each. A phone is at most breakpoint.phoneMax wide (hostv2/src/neuTokens.json); wider starts one past it.
// CSS cannot read a variable in a media or container condition, so the literal is held here instead.
import { test, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const SRC = path.join(__dirname, '..', 'src');
const { phoneMax } = JSON.parse(fs.readFileSync(path.join(SRC, 'neuTokens.json'), 'utf8')).breakpoint || {};
const files = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(path.join(d, e.name)) : /\.(css|jsx?|mjs)$/.test(e.name) ? [path.join(d, e.name)] : []));
const all = files(SRC).map((f) => ({ f: path.relative(SRC, f), s: fs.readFileSync(f, 'utf8') }));

test('every width condition at the phone edge uses the one breakpoint', () => {
  expect(phoneMax).toBeGreaterThan(0);
  const near = all.flatMap(({ f, s }) => [...s.matchAll(/\b(min|max)-width:\s*(\d+(?:\.\d+)?)px\s*\)/g)].filter((m) => Math.abs(Number(m[2]) - phoneMax) <= 10).map((m) => ({ f, side: m[1], px: Number(m[2]) })));
  expect(near.length).toBeGreaterThan(0);
  expect(near.filter((q) => !(q.side === 'max' ? q.px === phoneMax : q.px > phoneMax && q.px <= phoneMax + 1)).map((q) => `${q.f}: ${q.side}-width ${q.px}px`)).toEqual([]);
});

// a container condition cannot read a token, so the legend turns on a token inside its own flex-basis (e2e/moneyGraph measures it)
test('the money legend stacks by its own width, at size.legendStack', () => {
  const css = all.find((x) => x.f === 'neu-vp-money.css').s;
  expect(css).toMatch(/var\(--neu-sz-legendStack\) - 100%/);
  expect(css).not.toMatch(/@media[^{]*\{[^}]*neu-vp-band\{ display:grid/);
});
