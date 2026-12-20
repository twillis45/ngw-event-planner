// A ROOT src/lib/*.js FILE IS ESM SYNTAX IN A CJS-TYPED PACKAGE (12/20/2026). The root package.json has no "type":"module", so Node 20
// loads src/lib/*.js as CommonJS: `import { x } from '../../src/lib/x.js'` and even `await import(...)` throw. Node 22 sniffs the syntax and
// hides it, which is how the WebKit full suite died at load on GitHub (Node 20) while passing here. A spec reads such a file's own text
// and imports THAT as a module, so the answer still comes from the one source, with no second copy. Only for a file with no imports of its own.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT_LIB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'src', 'lib');

export const loadRootLib = async (name) => {
  const src = readFileSync(path.join(ROOT_LIB, name), 'utf8');
  if (/^\s*import\b|\brequire\(/m.test(src)) throw new Error('loadRootLib: src/lib/' + name + ' imports other files; a data: module cannot resolve them');
  return import('data:text/javascript;base64,' + Buffer.from(src).toString('base64'));
};
