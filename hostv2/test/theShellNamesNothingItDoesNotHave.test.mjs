// THE SHELL NAMES NOTHING IT DOES NOT HAVE (12/8/2026). Merging two branches
// kept a use of SECTION_PAGE from one and dropped its export from the other.
// The build passed, every unit suite passed, and every screen read "This screen
// stopped working" — a use of a name nothing defines is a crash at render time
// that only a browser or a linter sees. This reads the shell's own sources with
// ESLint's no-undef so that class of merge error fails in unit, in seconds.
//
// KNOWN holds what main already carried when this was written (three names in
// code a render has not reached). It may only shrink: a name added here is a
// crash someone chose to ship.
import { describe, it, expect } from 'vitest';
import { ESLint } from 'eslint';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const SRC = join(dirname(fileURLToPath(import.meta.url)), '..', 'src');
const KNOWN = ['HostShellV2.jsx: li', 'HostShellV2.jsx: moneyRows', '*: LS_CUSTOM'];

describe('the shell’s sources', () => {
  it('use no name that nothing defines', async () => {
    const eslint = new ESLint({
      useEslintrc: false,
      overrideConfig: {
        parserOptions: { ecmaVersion: 2022, sourceType: 'module', ecmaFeatures: { jsx: true } },
        env: { browser: true, es2022: true, node: true },
        rules: { 'no-undef': 'error' },
      },
    });
    const results = await eslint.lintFiles([join(SRC, '*.jsx'), join(SRC, '*.js')]);
    const found = [];
    for (const r of results) {
      const file = r.filePath.split('/').pop();
      for (const m of r.messages) {
        if (m.ruleId !== 'no-undef') continue;
        const name = (m.message.match(/'([^']+)'/) || [])[1];
        const known = KNOWN.includes(`${file}: ${name}`) || KNOWN.includes(`*: ${name}`);
        if (!known) found.push(`${file}:${m.line} ${name}`);
      }
    }
    expect(found).toEqual([]);
  }, 120_000);
});
