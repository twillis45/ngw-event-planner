// EVERY ANSWER IS THE OPTION ROW (styling diag and review, 12/31/2026): a row drawn with .decopt is built by optBody (radio,
// name, mark, reasons), so no screen keeps a second row of its own. The one exception is listed with its reason.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const SRC = path.join(__dirname, '..', 'src');
const rows = fs.readdirSync(SRC, { recursive: true }).filter((f) => String(f).endsWith('.jsx')).flatMap((f) => {
  const s = fs.readFileSync(path.join(SRC, String(f)), 'utf8');
  // an element whose class list holds the row's own class: "decopt", "decopt pick", or either built in braces
  return [...s.matchAll(/<(button|div)\b[^\n]*?className=(?:"decopt(?: pick)?"|\{[^}\n]*'decopt[ '][^}\n]*\})/g)]
    .map((m) => s.slice(m.index, s.indexOf(`</${m[1]}>`, m.index)));
});
// an address the lookup found is a search result, not an answer to a question
const EXCEPT = ['<button type="button" className="decopt" {...rest}>'];

describe('every answer row is the option row', () => {
  it('finds the rows', () => expect(rows.length).toBeGreaterThan(EXCEPT.length));
  it('each one is built by optBody', () => {
    const own = rows.filter((r) => !r.includes('optBody(') && !EXCEPT.some((e) => r.startsWith(e)));
    expect(own.map((r) => r.slice(0, 120))).toEqual([]);
  });
});
