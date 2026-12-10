// Owner 12/10: "This screen stopped working" on Hiring and Calls, "ee is not a function · in PartPage".
// The Start to finish fold passed a boolean to setPathOpen, whose argument is an updater (fn(o)).
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
const PP = fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'guestsKit', 'PartPage.jsx'), 'utf8');
describe('Start to finish opens without crashing', () => {
  it('setPathOpen is only ever called with an updater function', () => {
    const calls = [...PP.matchAll(/setPathOpen\((.{0,24})/g)].map((m) => m[1]);
    expect(calls.length).toBeGreaterThan(0);
    // Every call starts an arrow function: "(o) => …" or "() => …".
    for (const c of calls) expect(c).toMatch(/^\(\w*\)\s*=>/);
  });
});
