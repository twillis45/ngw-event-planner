// A ROOT src/lib/*.js FILE IS ESM SYNTAX IN A CJS-TYPED PACKAGE (12/20/2026). The root package.json has no "type":"module", so Node 20
// loads src/lib/*.js as CommonJS: `import { x } from '../../src/lib/x.js'` and even `await import(...)` throw. Node 22 sniffs the syntax and
// hides it, which is how the WebKit full suite died at load on GitHub (Node 20) while passing here. A spec reads such a file's own text
// and imports THAT as a module, so the answer still comes from the one source, with no second copy. Only for a file with no imports of its own.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT_LIB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'src', 'lib');

const asModule = (code) => import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'));

// loadRootLib('x.js')                  a file with no imports: its own text, as a data: module.
// loadRootLib('x.js', { bundle: true }) a file that imports siblings (extensionless ones too): esbuild bundles the REAL sources into one module.
//   esbuild ships with vite (a transitive dependency, not in package.json), so this adds no dependency; Node 20 cannot link the CJS-typed files itself.
export const loadRootLib = async (name, { bundle = false } = {}) => {
  const file = path.join(ROOT_LIB, name);
  if (bundle) {
    const { build } = await import('esbuild');
    const out = await build({ entryPoints: [file], bundle: true, format: 'esm', platform: 'node', write: false, logLevel: 'silent' });
    return asModule(out.outputFiles[0].text);
  }
  const src = readFileSync(file, 'utf8');
  if (/^\s*import\b|^\s*export\b[^;]*?\bfrom\s*['"]|\bimport\(|\brequire\(/m.test(src)) throw new Error('loadRootLib: src/lib/' + name + ' imports other files; pass { bundle: true }');
  return asModule(src);
};
