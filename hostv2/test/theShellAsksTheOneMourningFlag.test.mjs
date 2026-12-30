// The host shell, the guest's invite and the vendor's brief ask lib/solemn for a
// mourning day and lib/shareWords for what a share says. Two of them kept their
// own word list, which is how "Funeral for my dad" went out as a party
// (12/30/2026). src/lib/__tests__/griefIsNeverAParty.test.js runs the rule itself.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';

const dir = new URL('../src/', import.meta.url);
const files = readdirSync(dir).filter((f) => /\.(js|jsx)$/.test(f)).map((f) => [f, readFileSync(new URL(f, dir), 'utf8')]);
const code = (s) => s.split('\n').filter((l) => !/^\s*(\/\/|\*|\{\/\*)/.test(l));

describe('one mourning flag in the shell', () => {
  it('no page keeps its own list of grief words', () => {
    const copies = files.filter(([, s]) => code(s).some((l) => /\b(?:memorial|funeral|repast)\|\w|\w\|(?:memorial|funeral|repast)\b/i.test(l))).map(([f]) => f);
    expect(copies).toEqual([]);
  });
  it('no page writes its own share words', () => {
    const own = files.filter(([, s]) => code(s).some((l) => /You’re invited to '|You’re invited to \$|\|\| 'You’re invited'/.test(l))).map(([f]) => f);
    expect(own).toEqual([]);
  });
  it('the occasion search box asks lib/occasionSearch', () => {
    expect(files.find(([f]) => f === 'HostShellV2.jsx')[1]).toContain('searchOccasions(typeQuery, HOST_TYPES)');
  });
  it('the invite takes its words from the day, not from the colors picked', () => {
    expect(files.find(([f]) => f === 'InviteV2.jsx')[1]).toContain('const mourning = isSolemnEvent(event);\n  const somber = mourning ||');
  });
  it('a mourning day is not counted down to: every countdown on the guest page asks the flag', () => {
    const page = files.find(([f]) => f === 'InviteV2.jsx')[1];
    const drawn = page.split('\n').filter((l) => /days > 0/.test(l));
    expect(drawn.length).toBe(2);
    expect(drawn.filter((l) => !l.includes('!mourning'))).toEqual([]);
  });
});
