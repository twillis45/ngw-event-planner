// ─── YOUR MONEY, THE WELL (owner 12/10/2026 6:01 AM: "parity with MN section"; canvas MN7, MN6, MN9, MN10) ─────────
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const read = (f) => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8');
const JSX = read('PartsKitV2.jsx');
const CSS = read('neu-money.css');
const mine = CSS.slice(CSS.indexOf("YOUR MONEY, THE WELL"));

describe('Your money is a well that fills to what it should cost (behind ?neu=1)', () => {
  it('draws the well from the real figures, and only under the flag', () => {
    expect(JSX).toContain('function MoneyWell({ mf, rows, owed, a, foot = null })');
    expect(JSX).toContain('{neu && mb && well && <MoneyWell mf={mf} rows={costRows} owed={s.owed} a={a} foot={');
    expect(JSX).toContain('!(neu && well) && <div className="hbar partbar"');   // the flat bar stays off-flag
    expect(JSX).toContain('moneyText(mf, \'planned\')');
    expect(read('styles.css')).toContain('.neu-moneywell, .neu-costcard, .neu-costtotal, .neu-niceline{ display:none; }');
  });
  it('Expected costs are raised rows, "estimate" is a word beside a light, and the total is carved; nice-to-haves read the spend', () => {
    expect(JSX).toContain('className="neu-cr-led"');
    expect(JSX).toContain('data-money-total');
    expect(JSX).toContain('spend.optionalLines > 0 && spend.optionalHigh > 0');
    expect(mine).toContain('.neu-costcard{');
    expect(mine).toContain('.neu-costtotal{');
  });
  it('the more sheet is raised keys, two to a row', () => {
    expect(mine).toContain('.partmore[data-more="money"] .grp{ display:grid; grid-template-columns:repeat(2');
  });
  it('every selector is scoped, there is no colour literal and no gradient', () => {
    const body = mine.replace(/\/\*[\s\S]*?\*\//g, '');
    for (const sel of body.split('{').slice(0, -1).map((x) => x.split('}').pop()).flatMap((x) => x.split(',')).map((x) => x.trim()).filter(Boolean))
      expect(/^(\[data-neu\]|\.neu-)/.test(sel), sel).toBe(true);
    expect(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i.test(body)).toBe(false);
    expect(body).not.toContain('gradient(');
  });
});
