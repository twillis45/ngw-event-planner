// <input type="time"> draws only "17:00"; a stored "5:00 PM" shows as an empty box (The Day > Full agenda, 12/26/2026).
// Every time field reads through lib/clock's clock24, the one conversion for a time field.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { clock24 } from '@app/lib/clock';

// Fields whose value only ever comes from the field itself (or from clock24 when it is opened). Shrink-only.
const OWN_STATE = { 'CalendarSheet.jsx': ['f.time'], 'HostShellV2.jsx': ['conflictTime'] };

const dir = new URL('../src/', import.meta.url);
const fields = fs.readdirSync(dir, { recursive: true }).filter((f) => f.endsWith('.jsx')).flatMap((file) => {
  const code = fs.readFileSync(new URL(file, dir), 'utf8').replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, '');
  return [...code.matchAll(/<input\b[^<]*?type=(?:"time"|\{'time'\})[\s\S]*?\/>/g)].map((m) => ({ file, value: (/\bvalue=\{([^}]*)\}/.exec(m[0]) || [])[1] || '' }));
});

describe('every time field reads the one clock', () => {
  it('finds the time fields', () => { expect(fields.length).toBeGreaterThan(0); });
  it('each one\'s value goes through clock24, or is its own state', () => {
    const raw = fields.filter((f) => !/^clock24\(/.test(f.value) && !(OWN_STATE[f.file] || []).includes(f.value));
    expect(raw).toEqual([]);
  });
  it('the exceptions are still there (remove a row when its field goes)', () => {
    for (const [file, values] of Object.entries(OWN_STATE)) for (const v of values) expect(fields).toContainEqual({ file, value: v });
  });
  it('clock24 reads both stored forms', () => {
    expect(clock24('1:00 PM')).toBe('13:00');
    expect(clock24('13:00')).toBe('13:00');
    expect(clock24('about one')).toBe('');
  });
});
