// ─── A HELPER'S OR PERSON'S NAME IS PICKED, NOT TYPED BLIND (owner 12/28/2026: "No dropdown single source") ───
// Every field where the host names one of their own people is BringerPicker (the list, plus "someone not on it"). A raw <input> with one of
// these names, anywhere in src, fails here. Browser half: e2e/aHelpersNameIsPickedFromTheList.spec.mjs.
// Not on this list, on purpose: a guest's or a traveler's own name, a vendor's or a hotel's contact, the plan's "who it's for" and
// "Hosted by", and "Who's staying" (more than one name in one field).
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src');
// 'Helper supplying this' was the Space sheet's field; on Gear it is "Who’s got it" (12/28/2026). The old name stays banned as a raw input.
const RETIRED = ['Helper supplying this'];
const FIELDS = [...RETIRED, 'Who’s got it', 'Borrowed from whom', 'Day-of contact name vendors see', 'Add someone to the split', 'Their name', 'Who is helping', 'Who is bringing it', 'Who\'s bringing it'];
const files = fs.readdirSync(SRC, { recursive: true }).filter((f) => f.endsWith('.jsx') && f !== 'BringerPicker.jsx');
// each raw <input …/> as written (braces may hold ">" so the tag is read to its closing "/>")
const inputs = files.flatMap((f) => (fs.readFileSync(path.join(SRC, f), 'utf8').match(/<input\b[\s\S]*?\/>/g) || []).map((tag) => ({ f, tag })));

describe('a person\'s name comes from the one picker', () => {
  it('(premise) the scan reads inputs, and every named field is drawn by the picker somewhere', () => {
    expect(inputs.length).toBeGreaterThan(50);
    const all = files.map((f) => fs.readFileSync(path.join(SRC, f), 'utf8')).join('\n');
    const uses = (all.match(/<BringerPicker\b[\s\S]*?\/>/g) || []).join('\n');
    for (const n of FIELDS.filter((n) => !/bringing/.test(n) && !RETIRED.includes(n))) expect(uses, n).toContain(n);
  });
  it('no raw input takes one of those names', () => {
    const raw = inputs.filter(({ tag }) => FIELDS.some((n) => tag.includes('aria-label="' + n)) || /aria-label="[^"]*(helper name|from whom)/i.test(tag))
      .map(({ f, tag }) => f + ': ' + tag.slice(0, 120));
    expect(raw).toEqual([]);
  });
});
