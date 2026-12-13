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
    expect(fnBody('addPhoto')).toContain('processPhoto(file, mode)');
    expect(fnBody('readAgain')).toContain("processPhoto(file, 'again')");
  });
  it('a read mode is set only by choose(), and choose is called only from a button onClick', () => {
    expect(all(sheet, /modeRef\.current = (?!null)/g)).toHaveLength(1);
    const calls = all(sheet, /\bchoose\(/g).filter((i) => sheet.slice(i - 12, i) !== 'const ');
    expect(calls.length).toBeGreaterThanOrEqual(4);
    for (const i of calls) expect(sheet.slice(i - 10, i), 'choose( must follow onClick={() => ').toMatch(/=> $/);
  });
  it('the hidden file input starts no read of its own: no mode until a button sets one, and it is not a second control for assistive tech', () => {
    expect(sheet).toMatch(/const modeRef = useRef\(null\)/);
    const add = fnBody('addPhoto');
    expect(add).toMatch(/const mode = modeRef\.current;\s*modeRef\.current = null;/);   // one chosen file serves one tap
    expect(add).toMatch(/if \(file && mode\) processPhoto/);
    const at = sheet.indexOf('<input ref={fileRef}');
    const input = sheet.slice(at, sheet.indexOf('/>', at));
    expect(input).toContain('aria-hidden="true"');
    expect(input).not.toContain('aria-label');
  });
  it('every control that starts a read names the send beside it, in both looks', () => {
    const reads = all(sheet, /choose\('read'\)/g);
    expect(reads.length).toBeGreaterThanOrEqual(3);
    let named = 0;
    for (const i of reads) {
      const around = sheet.slice(i, i + 520);
      expect(around, 'unlabeled read control near ' + i).toContain(SENDS);   // reviewer 12/13/2026 F-5: the sheet as it was has its own line too
      named++;
    }
    expect(named).toBeGreaterThanOrEqual(3);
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

describe('Read again names the send, and sends once per tap', () => {
  it('the note beside Read again says it sends the photo to Anthropic’s AI again', () => {
    const at = sheet.indexOf('data-neu-rs-again');
    expect(at).toBeGreaterThan(-1);
    const row = sheet.slice(at, sheet.indexOf('data-neu-rs-act-replace', at));
    expect(row, 'Read again lost its send line').toContain('Sends the photo to Anthropic’s AI again');
  });
  it('readAgain sets its in-flight guard before the first await, and drops itself when the photo was removed', () => {
    const body = fnBody('readAgain');
    const firstAwait = body.indexOf('await ');
    expect(firstAwait).toBeGreaterThan(-1);
    const guard = body.indexOf('againRef.current = true');
    expect(guard, 'guard must be set').toBeGreaterThan(-1);
    expect(guard, 'guard must come before the first await').toBeLessThan(firstAwait);
    expect(body).toMatch(/againRef\.current \|\| abortRef\.current\) return/);
    expect(body).toMatch(/gen !== genRef\.current\) return/);
  });
  it('removing the photo stops a read in flight', () => {
    const body = fnBody('removePhoto');
    expect(body).toContain('genRef.current += 1');
    expect(body).toMatch(/stopReading\(\)/);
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
