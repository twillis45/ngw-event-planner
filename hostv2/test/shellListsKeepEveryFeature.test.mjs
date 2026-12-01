// THE SHELL'S LISTS KEEP EVERY FEATURE (owner: "every feature stays
// reachable"). The plan switcher, Search, All sections and the ☰ menu each left
// HostShellV2.jsx for a file of their own; shellListsFeatureMap.json lists what
// each did before the move and a piece of code that still reaches it. This fails
// when a feature has no stated place or its code is gone.
import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const map = JSON.parse(readFileSync(join(root, 'test', 'shellListsFeatureMap.json'), 'utf8'));
const has = (f) => { const p = join(root, f.file); return existsSync(p) && readFileSync(p, 'utf8').includes(f.contains); };

describe('the shell lists keep every feature', () => {
  it('ids are unique and every feature says where it is', () => {
    const ids = map.features.map((f) => f.id);
    expect(ids.length).toBe(new Set(ids).size);
    expect(map.features.filter((f) => !String(f.where || '').trim()).map((f) => f.id)).toEqual([]);
  });
  it('each surface maps its features', () => {
    for (const s of ['plans', 'search', 'sections', 'menu']) expect(map.features.filter((f) => f.surface === s).length).toBeGreaterThan(5);
  });
  it('every feature is still reached', () => {
    expect(map.features.filter((f) => !has(f.reach)).map((f) => f.id + ' (' + f.reach.file + ': ' + f.reach.contains + ')')).toEqual([]);
  });
  it('each surface lives in its own file, out of HostShellV2.jsx', () => {
    const shell = readFileSync(join(root, 'src', 'HostShellV2.jsx'), 'utf8');
    for (const [file, tag] of [['PlanSwitcherSheet', '<PlanSwitcherSheet'], ['SearchPalette', '<SearchPalette'], ['AllSectionsSheet', '<AllSectionsSheet'], ['ShellMenuSheet', '<ShellMenuSheet']]) {
      expect(existsSync(join(root, 'src', file + '.jsx')), file).toBe(true);
      expect(shell.includes(tag), tag).toBe(true);
    }
    // The old bodies are gone from the shell, not kept beside the new files.
    expect(shell.includes('className="palette-list"')).toBe(false);
    expect(shell.includes('<div className="navrows">')).toBe(false);
    expect(shell.includes('className="tt-tile"')).toBe(false);
  });
});
