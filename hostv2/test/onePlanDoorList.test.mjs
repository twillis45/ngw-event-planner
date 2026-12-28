// ONE PLAN LIST, ONE PLACE FOR ITS DOORS AND ITS COUNTS (audit of the 12/2026 fixes, row 7; "Feeling stuck?" stays, owner 12/27/2026).
// planDoors.js decides which doors the list has; the Your plan page, its plate and the All-sections sheet draw what it returns. How many keys go
// across at each width is a token. Before this, three files inserted "Feeling stuck?" by the same line and two of the counts were typed.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const SRC = path.join(__dirname, '..', 'src');
const read = (f) => fs.readFileSync(path.join(SRC, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const RENDERERS = ['HostShellV2.jsx', 'AllSectionsSheet.jsx', 'planDoors.js'];

describe('the plan list is decided once', () => {
  it('"Feeling stuck?" is made a door in one place', () => {
    const made = RENDERERS.flatMap((f) => [...read(f).matchAll(/k:\s*'help',\s*label:\s*'Feeling stuck\?'/g)].map(() => f));
    expect(made).toEqual(['planDoors.js']);
  });
  it('the Pass door is named by PASS_DOOR where a door id is compared', () => {
    expect(RENDERERS.flatMap((f) => [...read(f).matchAll(/\.k\s*[!=]==\s*'pass'|kind\s*===\s*PASS_DOOR/g)].map((m) => f + ': ' + m[0]))).toEqual([]);
  });
  it('no plan key column count is typed', () => {
    const typed = ['neu-sections.css', 'neu-vp-shell.css'].flatMap((f) => [...read(f).matchAll(/\.yp-panel\s*\{[^}]*grid-template-columns:\s*repeat\((\d+)/g)].map((m) => f + ': ' + m[1]));
    expect(typed).toEqual([]);
  });
});
