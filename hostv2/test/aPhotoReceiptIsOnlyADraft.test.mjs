// ─── A PHOTO RECEIPT IS ONLY A DRAFT (12/8/2026) ─────────────────────────────
// A model reads a receipt photo. Whatever it reads, the host checks before
// anything saves (06_AI_GROUNDING review-first, UX_07 draft-only). Source guard:
//   - saving reads the draft's total FIELD, never the raw reading;
//   - the sheet's split reads that same field;
//   - the photo goes through the one client (lib/aiProxy), not a second fetch;
//   - the copy says a model read it and that she checks it, and never claims a
//     scan, "AI-powered", or that the app learns.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const read = (p) => readFileSync(join(here, '..', p), 'utf8');
const sheet = read('src/ReceiptSheet.jsx');
const shell = read('src/HostShellV2.jsx');
const proxy = readFileSync(join(here, '..', '..', 'src/lib/aiProxy.js'), 'utf8');
const photo = readFileSync(join(here, '..', '..', 'src/lib/receiptPhoto.js'), 'utf8');
const keepLib = readFileSync(join(here, '..', '..', 'src/lib/receiptPhotoKeep.js'), 'utf8');

const fnBody = (src, name) => {
  const at = src.indexOf('const ' + name + ' = ');
  expect(at, name + ' exists').toBeGreaterThan(-1);
  const open = src.indexOf('{', at);
  let depth = 0;
  for (let i = open; i < src.length; i++) {
    if (src[i] === '{') depth++;
    else if (src[i] === '}' && --depth === 0) return src.slice(open, i + 1);
  }
  throw new Error('unbalanced ' + name);
};

describe('a photo reading never reaches the saved receipt except through the total field', () => {
  it('saveReceiptDraft saves rcpt.total, and does not read the reading', () => {
    const body = fnBody(shell, 'saveReceiptDraft');
    expect(body).toContain('total: rcpt.total');
    expect(body).not.toMatch(/rcpt\.read|\.read\b/);
  });
  it('the sheet shares the draft total, not the reading, and the reading has no save path', () => {
    expect(sheet).toContain('receiptSplit(event, plan, draft.total');
    expect(sheet).not.toMatch(/draft\.read\.total/);
    expect(sheet).not.toMatch(/onSave\([^)]*seen/);
  });
  it('the reading fills the draft only through applyReceiptRead', () => {
    expect(sheet).toContain('applyReceiptRead({ ...draftRef.current }, found)');
    expect(sheet).not.toMatch(/onChange\(\{\s*total:\s*[^}]*\bfound\b/);
  });
  it('the route is called from the one client, nowhere else in the shell', () => {
    expect(proxy).toContain('/api/ai/parse-receipt');
    expect(shell).not.toContain('parse-receipt');
    expect(sheet).not.toContain('parse-receipt');
    expect(sheet).not.toMatch(/\bfetch\(/);
  });
});

describe('the words say a model read it, and she checks it', () => {
  it('the action, the working line, the result line and the list heading', () => {
    expect(sheet).toContain('Read from a photo');
    expect(sheet).toContain('Reading your receipt…');
    expect(sheet).toContain('What the photo showed');
    expect(photo).toContain('Read from your photo by a model. Check it against the receipt.');
    expect(sheet).toContain('the company behind the reader');
  });
  it('no scan, no AI-powered, no learning', () => {
    for (const [name, src] of [['ReceiptSheet.jsx', sheet], ['receiptPhoto.js', photo], ['receiptPhotoKeep.js', keepLib]]) {
      const strings = src.split('\n').filter((l) => !/^\s*(\/\/|\*)/.test(l)).join('\n');
      expect(strings, name).not.toMatch(/\bscan(s|ned|ning)?\b/i);
      expect(strings, name).not.toMatch(/AI-powered|AI powered|magic|smart/i);
      expect(strings, name).not.toMatch(/\blearn/i);
    }
  });
  it('the focus trap does not land on the hidden file input', () => {
    expect(sheet).toContain(':not([type="file"])');
  });
});

describe('the photo kept with a receipt (owner, 12/8/2026)', () => {
  it('is kept by default, and the choice is hers before it goes up', () => {
    expect(sheet).toContain("draft.keep !== false");
    expect(sheet).toContain('Keep the photo with this receipt');
    expect(sheet).toContain('private to the people hosting this plan');
  });
  it('shows "Kept with this receipt" and Remove photo, and views larger through the shared viewer', () => {
    expect(sheet).toContain('Kept with this receipt');
    expect(sheet).toContain('Remove photo');
    expect(sheet).toContain("import PhotoViewer from './PhotoViewer.jsx'");
  });
  it('the receipt record gets a path only: saving passes rcpt.photo, and the sheet never touches image bytes', () => {
    expect(fnBody(shell, 'saveReceiptDraft')).toContain('photo: rcpt.photo');
    expect(shell).toContain('photo: (rec && rec.photo) || null');
    expect(sheet).not.toMatch(/data:image|atob\(|btoa\(|toDataURL/);
  });
  it('a photo that was never saved is deleted on Cancel and on Remove; Save deletes NO file (Undo must work)', () => {
    expect(shell).toMatch(/rcpt\.photo !== rcpt\.photoSaved\) removeReceiptPhoto\(event\.id, rcpt\.photo\)/);
    expect(fnBody(shell, 'saveReceiptDraft')).not.toContain('removeReceiptPhoto');
    expect(sheet).toContain('removeReceiptPhoto(eventId, path)');
  });
  it('the photo calls live in the one client, with no key and no signed URL stored', () => {
    expect(keepLib).toContain('/receipt-photos');
    expect(shell).not.toContain('/receipt-photos');
    expect(sheet).not.toContain('/receipt-photos');
    expect(sheet + shell).not.toMatch(/localStorage[^;]*receiptPhotoUrl|sessionStorage[^;]*receiptPhotoUrl/);
  });
});

describe('the independent review fixes (12/8/2026)', () => {
  it('B1: before any photo goes anywhere, the sheet says reading sends it to Anthropic and that we do not keep it unless she does', () => {
    expect(sheet).toContain('Reading sends the photo to Anthropic, the company behind the reader.');
    expect(sheet).toContain('We don’t keep it unless you keep it with this receipt.');
    expect(sheet).toMatch(/data-rs-photo-fine/);
    const wn = readFileSync(join(here, '..', 'src/whatsNew.json'), 'utf8');
    expect(wn).toContain('Anthropic, the company behind the reader');
    expect(wn).toContain('we don’t keep it unless you keep it with the receipt');
  });
  it('B2: "Read from a photo" shows only when the server says it can read; Keep a photo stays', () => {
    expect(sheet).toContain('receiptReadAvailable');
    // Read is drawn only inside `readOk && …` (the depth look adds `&& !(neu && draft.photo)`, which only narrows it).
    expect(sheet).toMatch(/\{readOk && [^\n]*\? \(neu \? \(\s*<div[^>]*>\s*<button[^>]*data-rs-read /);
    expect(sheet.match(/<button[^>]*data-rs-read /g)).toHaveLength(2);   // both forms of it sit inside that one gate
    expect(sheet).toContain('data-rs-keep-only');
  });
  it('S1: the total on the photo sits beside the typed total, with the mismatch said in words', () => {
    expect(sheet).toContain('data-rs-photo-total');
    expect(sheet).toContain('This doesn’t match the total you typed.');
    expect(sheet).toContain('data-rs-check-note');
  });
  it('S3: deletion copy says "within a few days", never "deleted when"', () => {
    const wn = readFileSync(join(here, '..', 'src/whatsNew.json'), 'utf8');
    expect(wn).toContain('deleted from storage within a few days');
    expect(wn).toContain('within a few days of deleting the receipt or the plan');
    expect(wn).not.toMatch(/It.s deleted when you delete/);
  });
  it('S5: the file input has no capture attribute, so an existing photo can be picked', () => {
    expect(sheet).not.toMatch(/capture\s*=/);
  });
  it('N1: the kept photo is attached the moment its upload finishes, before the read is awaited', () => {
    const body = fnBody(sheet, 'processPhoto');   // addPhoto hands the file to processPhoto, which also serves "Read again"
    const attach = body.indexOf('onChange({ photo: path })');
    const awaitAll = body.indexOf('await Promise.all');
    expect(attach).toBeGreaterThan(-1);
    expect(attach).toBeLessThan(awaitAll);
  });
  it('N3: a kept photo can be seen and removed on a run with nothing checked off', () => {
    expect(sheet).toMatch(/canAsk && draft\.photo \? \(\s*<div className="rs-photo" data-rs-photo>\{keptRow\}\{notes\}<\/div>/);
  });
  it('the status request is made once through the one client', () => {
    expect(proxy).toContain('receiptReadAvailable');
    expect(proxy).toContain('data.receipt_parse === true');
    expect(shell).not.toContain('/api/ai/status');
  });
});
