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
    expect(sheet).toContain('A model reads the photo');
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
  it('a photo that was never saved is deleted on Cancel and on Remove; a saved one on Save', () => {
    expect(shell).toMatch(/rcpt\.photo !== rcpt\.photoSaved\) removeReceiptPhoto\(event\.id, rcpt\.photo\)/);
    expect(shell).toMatch(/rcpt\.photoSaved !== rcpt\.photo\) removeReceiptPhoto\(event\.id, rcpt\.photoSaved\)/);
    expect(sheet).toContain('removeReceiptPhoto(eventId, path)');
  });
  it('the photo calls live in the one client, with no key and no signed URL stored', () => {
    expect(keepLib).toContain('/receipt-photos');
    expect(shell).not.toContain('/receipt-photos');
    expect(sheet).not.toContain('/receipt-photos');
    expect(sheet + shell).not.toMatch(/localStorage[^;]*receiptPhotoUrl|sessionStorage[^;]*receiptPhotoUrl/);
  });
});
