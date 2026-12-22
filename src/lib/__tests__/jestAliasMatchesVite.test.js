// One source for the "@app" alias (rule 11). Vite (hostv2/vite.config.js) defines it; CRA jest cannot read that
// file, so package.json's jest.moduleNameMapper restates it. This test makes the two agree or fail by name.
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..', '..', '..');

test('jest "@app/*" maps to the same directory the vite "@app" alias does', () => {
  const vite = fs.readFileSync(path.join(root, 'hostv2', 'vite.config.js'), 'utf8');
  const m = vite.match(/alias:\s*\{\s*'@app':\s*path\.resolve\(__dirname,\s*'([^']+)'\)/);
  expect(m).not.toBeNull();
  const viteTarget = path.resolve(root, 'hostv2', m[1]);

  const mapper = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).jest.moduleNameMapper;
  const to = mapper['^@app/(.*)$'];
  expect(to).toBeDefined();
  expect(to.endsWith('/$1')).toBe(true);
  const jestTarget = path.resolve(to.replace('<rootDir>', root).slice(0, -'/$1'.length));

  expect(jestTarget).toBe(viteTarget);
});
