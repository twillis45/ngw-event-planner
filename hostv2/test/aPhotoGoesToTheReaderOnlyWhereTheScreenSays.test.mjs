// ─── A PHOTO GOES TO THE READER ONLY WHERE THE SCREEN SAYS SO (12/13/2026) ───
// Owner rule: a photo goes to Anthropic's reader ONLY when the host taps a control that says so.
// Source guards on the receipt sheet (the e2e RULE cases open the real screen):
//   - the reader (parseReceiptPhoto) is called in one place, processPhoto, which is reached only from addPhoto
//     (the file she chose) and readAgain;
//   - every control that starts a read (choose('read')) sits beside a line that says "Sends the photo to Anthropic's AI",
//     outside the hideable photo details;
//   - Replace photo only keeps (choose('keep')), never reads;
//   - readAgain is referenced only as a tap handler, never from an effect or a call.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const sheet = readFileSync(join(here, '..', 'src/ReceiptSheet.jsx'), 'utf8');
const SENDS = 'Sends the photo to Anthropic’s AI';
const all = (src, re) => [...src.matchAll(re)].map((m) => m.index);
const block = (src, at) => {                                  // the balanced (...) or {...} that opens at src[at]
  const open = src[at]; const close = open === '(' ? ')' : '}';
  let depth = 0;
  for (let i = at; i < src.length; i++) {
    if (src[i] === open) depth++;
    else if (src[i] === close && --depth === 0) return src.slice(at, i + 1);
  }
  throw new Error('unbalanced at ' + at);
};
const fnBody = (name) => { const at = sheet.indexOf('const ' + name + ' = '); expect(at, name).toBeGreaterThan(-1); return block(sheet, sheet.indexOf('{', at)); };

describe('the reader is reached only from a tap the screen labels', () => {
  it('parseReceiptPhoto is called once, inside processPhoto', () => {
    expect(all(sheet, /parseReceiptPhoto\(/g)).toHaveLength(1);
    expect(fnBody('processPhoto')).toContain('parseReceiptPhoto(');
  });
  it('processPhoto is called only from addPhoto (her chosen file) and readAgain', () => {
    const calls = all(sheet, /processPhoto\(/g).filter((i) => sheet.slice(i - 12, i) !== 'const ');
    expect(calls).toHaveLength(2);
    expect(fnBody('addPhoto')).toContain('processPhoto(file, modeRef.current)');
    expect(fnBody('readAgain')).toContain("processPhoto(file, 'again')");
  });
  it('a read mode is set only by choose(), and choose is called only from a button onClick', () => {
    expect(all(sheet, /modeRef\.current = /g)).toHaveLength(1);
    const calls = all(sheet, /\bchoose\(/g).filter((i) => sheet.slice(i - 12, i) !== 'const ');
    expect(calls.length).toBeGreaterThanOrEqual(4);
    for (const i of calls) expect(sheet.slice(i - 10, i), 'choose( must follow onClick={() => ').toMatch(/=> $/);
  });
  it('every depth-look control that starts a read names the send beside it', () => {
    const reads = all(sheet, /choose\('read'\)/g);
    expect(reads.length).toBeGreaterThanOrEqual(3);
    let named = 0;
    for (const i of reads) {
      const around = sheet.slice(i, i + 520);
      if (around.includes(SENDS)) { named++; continue; }
      // the one exception is the sheet as it was (?neu=1 off): its button is covered by the always-shown paragraph that says reading sends the photo
      expect(around, 'unlabeled read control near ' + i).toMatch(/Read from a photo<\/button>\) : null/);
      expect(sheet).toContain('Reading sends the photo to Anthropic, the company behind the reader.');
    }
    expect(named).toBeGreaterThanOrEqual(2);
  });
  it('the send line is never inside the hideable details', () => {
    const fineAt = sheet.indexOf('const fine = ');
    const fine = sheet.slice(fineAt, sheet.indexOf('const photo = ', fineAt));
    expect(fine).not.toContain(SENDS);
    const hides = all(sheet, /hideDetails \? null/g);
    expect(hides).toHaveLength(1);
    expect(block(sheet, sheet.indexOf('{', hides[0] - 2)).includes(SENDS)).toBe(false);
  });
  it('Replace photo only keeps the new photo; it never starts a read', () => {
    const at = sheet.indexOf('data-neu-rs-replace');
    const btn = sheet.slice(at, sheet.indexOf('</button>', at));
    expect(btn).toContain("choose('keep')");
    expect(btn).not.toMatch(/'read'|readOk \?/);
  });
});

describe('Read again never runs without a tap', () => {
  it('readAgain is defined once and referenced once, as the onClick handler', () => {
    expect(all(sheet, /readAgain/g)).toHaveLength(2);
    expect(sheet).toMatch(/const readAgain = async \(\) =>/);
    expect(sheet).toMatch(/onClick=\{readAgain\}/);
    expect(sheet).not.toMatch(/readAgain\(/);
  });
  it('no effect calls a read, a choose, or readAgain', () => {
    const effects = all(sheet, /useEffect\(/g);
    expect(effects.length).toBeGreaterThan(3);
    for (const i of effects) {
      const body = block(sheet, sheet.indexOf('(', i));
      expect(body, body.slice(0, 80)).not.toMatch(/readAgain|processPhoto|parseReceiptPhoto|\bchoose\(|\.click\(\)/);
    }
  });
});
