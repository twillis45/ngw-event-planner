// ─── THE MONEY SHEETS, IN THE DEPTH LOOK (canvas MN3, MN4/MN11, MN5; owner 12/10/2026) ───
// Log a payment is a big readout, raised category keys (the picked one pressed, with the blue light), a 3×4
// keypad and one lit Record key; Find a way back under is raised cut rows that press in when picked, with a
// running total of only what the app priced; Split the costs is initials tokens, "What people paid" and
// "Who pays whom" rows. All of it is drawn only behind ?neu=1, from the data those sheets already have.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const read = (f) => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8');
const CSS = read('neu-money-sheets.css');
const body = CSS.replace(/\/\*[\s\S]*?\*\//g, '');
const SHELL = read('HostShellV2.jsx');
const KIT = read('NeuMoneySheets.jsx');
const SPLIT = read('CostSplitSheet.jsx');

describe('log a payment (MN3)', () => {
  it('the keypad types into the same amount field, which stays a field for a keyboard', () => {
    expect(KIT).toContain("const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'del'];");
    expect(SHELL).toContain('<PayKeypad value={payment.amount} onChange={v => setPaymentEntry({ ...payment, amount: v, error: \'\' })} />');
    expect(SHELL).toContain('className="field neu-pay-in" aria-label="Payment amount" type="text" inputMode="none"');
  });
  it('the category keys set the same budget entry the select sets', () => {
    expect(SHELL).toContain('<PayCats value={payment.rowId} onPick={v => setPaymentEntry({ ...payment, rowId: v, error: \'\' })}');
    expect(KIT).toContain('role="radio" aria-checked={o.value === value}');
    expect(CSS).toContain('.neu-cat[aria-checked="true"]{ box-shadow:var(--neu-press);');
    expect(CSS).toContain('background:var(--neu-now); box-shadow:var(--neu-glow-now);');
  });
  it('off the flag the form is the same number field and select as before', () => {
    expect(SHELL).toContain("{!neuMode && <label>Payment amount<input className=\"field\" style={{ minHeight: 'var(--tap-min)' }} aria-label=\"Payment amount\" type=\"number\" min=\"0.01\" step=\"0.01\" required");
    expect(SHELL).toContain("<form className={'payform' + (neuMode ? ' neu-payform' : '')}");
  });
  it('the keypad rule is the one written', () => {
    expect(KIT).toContain("if (key === 'del') return s.slice(0, -1);");
    expect(KIT).toContain("if (whole.length > 7 || (cents != null && cents.length > 2)) return s;");
  });
});

describe('find a way back under (MN4, MN11)', () => {
  it('the cut rows are budgetRecovery’s own suggestions, and only a skipped list line adds to the total', () => {
    expect(SHELL).toContain('const cutWays = withPickedWays(((recovery && recovery.suggestions) || []).slice(0, 4)');
    expect(SHELL).toContain('<CutRows suggestions={cutWays}');
    expect(SHELL).toContain('over={Number(recovery && recovery.overBudgetAmount) || 0}');
    expect(KIT).toContain('const isOn = (s) => !!(s.skipId && (skipped || {})[s.skipId]);');
    expect(KIT).toContain('suggestions.filter(isOn)');
    expect(KIT).toContain('Savings are estimates from your plan.');
  });
  it('a picked row is pressed in with the blue light; a tradeoff has the amber one beside ink words', () => {
    expect(CSS).toContain('.neu-cut.is-picked .neu-cut-pick{ box-shadow:var(--neu-press); }');
    expect(CSS).toContain('.neu-cut.is-picked .neu-cut-dot{ background:var(--neu-now); box-shadow:var(--neu-glow-now); }');
    expect(CSS).toContain('.neu-cut-warn{');
    expect(CSS).toContain('background:var(--neu-status-needs)');
  });
  it('off the flag the list is the old lines', () => {
    expect(SHELL).toContain("{!neuMode && (recovery.suggestions || []).slice(0, 4).map((s, i) => (");
    expect(SHELL).toContain("{neuMode ? 'Find a way back under' : 'A way back under'}");
  });
});

describe('split the costs (MN5)', () => {
  it('who is splitting, who paid and who pays whom come from the sheet’s own people and settle()', () => {
    expect(SPLIT).toContain('<SplitToken name={t.fromName} />');
    expect(SPLIT).toContain('<SplitToken name={t.toName} />');
    expect(SPLIT).toContain('data-split-tokens');
    expect(SPLIT).toContain("neu = false }) {");
    expect(SHELL).toContain('<CostSplitSheet neu={neuMode} ');
  });
  it('the old list and result stay when the flag is off', () => {
    expect(SPLIT).toContain('{!neu && resultEl}');
    expect(SPLIT).toContain('{!neu && people.length > 0 && (');
    expect(SPLIT).toContain("<li key={i}>{transferLine(t)}</li>");
  });
});

describe('the sheets are tokens only, scoped, with no gradient', () => {
  it('is loaded by the depth look', () => {
    expect(read('neu.css')).toContain("@import './neu-money-sheets.css';");
  });
  it('uses the state tokens, not colours of its own', () => {
    // --neu-ring-pick left this list 12/17/2026: the selected look is ONE recipe now (neu-selected.css, owner 12/16), so the sheets no longer hand-roll a selected shadow.
    for (const t of ['--neu-raise-sm', '--neu-press', '--neu-now', '--neu-glow-now', '--neu-led-size', '--neu-r-key', '--neu-r-card', '--neu-lit-hi'])
      expect(CSS).toContain(t);
    expect(body).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(|gradient\(/);
  });
  it('every selector starts [data-neu] or .neu-', () => {
    for (const m of body.matchAll(/([^{}]+)\{/g)) for (const one of m[1].split(',').map((x) => x.trim()).filter(Boolean)) expect(/^(\[data-neu\]|\.neu-)/.test(one)).toBe(true);
  });
  it('spacing sits on the ladder', () => {
    const off = [];
    for (const m of body.matchAll(/\b(margin|padding|gap)(-[a-z]+)?\s*:\s*([^;{}]+)/g)) for (const n of m[3].matchAll(/(?<![-\w.])(\d+(?:\.\d+)?)px/g)) if (![0, 1, 2, 4, 8, 12, 16, 20, 24, 32, 40, 48, 56, 64, 80].includes(Number(n[1]))) off.push(m[0]);
    expect(off).toEqual([]);
  });
});
