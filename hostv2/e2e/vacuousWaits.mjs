// ─── A WAIT THAT CANNOT WAIT (12/4/2026) ─────────────────────────────────────
//
// page.waitForFunction does NOT await a predicate that returns a Promise. The
// Promise itself is truthy, so the wait passes on its first check. Measured on
// @playwright/test 1.65.2: waitForFunction(async () => false) resolved in 22 ms.
// That is how theShellOpensWithoutSignal reloaded offline before its service
// worker had installed (5 of 120 stress runs red).
//
// An async check in the page goes through untilInPage (e2e/fixtures.mjs), which
// is expect.poll over page.evaluate: page.evaluate awaits the Promise and
// expect.poll retries until it is true. expect.poll itself awaits its callback,
// so an async poll is correct and is not flagged here.
//
// This finds every waitForFunction whose predicate is async, returns something
// Promise-like, or cannot be read from the source. test/noVacuousWaits.test.mjs
// runs it over e2e/.
import { parse } from '@babel/parser';

// Methods that return a Promise whatever they are called on. (caches.keys,
// caches.match and caches.open are caught by their root, `caches`.)
const PROMISE_MEMBERS = new Set(['then', 'catch', 'finally', 'json', 'text', 'blob', 'arrayBuffer',
  'getRegistration', 'getRegistrations', 'register', 'unregister', 'readText']);
const PROMISE_ROOTS = new Set(['Promise', 'caches', 'fetch']);

const rootName = (n) => {
  while (n && (n.type === 'MemberExpression' || n.type === 'OptionalMemberExpression' || n.type === 'CallExpression' || n.type === 'OptionalCallExpression')) {
    n = n.type.endsWith('CallExpression') ? n.callee : n.object;
  }
  return n && n.type === 'Identifier' ? n.name : null;
};

// Does this expression, as returned from a predicate, evaluate to a Promise?
const promiseLike = (e) => {
  if (!e) return false;
  switch (e.type) {
    case 'AwaitExpression': return true;
    case 'NewExpression': return e.callee.type === 'Identifier' && e.callee.name === 'Promise';
    case 'ConditionalExpression': return promiseLike(e.consequent) || promiseLike(e.alternate);
    case 'LogicalExpression': case 'SequenceExpression':
      return (e.expressions || [e.left, e.right]).some(promiseLike);
    case 'ParenthesizedExpression': return promiseLike(e.expression);
    case 'CallExpression': case 'OptionalCallExpression': {
      const c = e.callee;
      if (c.type === 'Identifier') return PROMISE_ROOTS.has(c.name);
      if (c.type === 'MemberExpression' || c.type === 'OptionalMemberExpression') {
        const prop = c.property && (c.property.name || c.property.value);
        return PROMISE_MEMBERS.has(prop) || PROMISE_ROOTS.has(rootName(c));
      }
      return false;
    }
    case 'MemberExpression': {
      // navigator.serviceWorker.ready is a Promise
      const prop = e.property && e.property.name;
      return prop === 'ready' && e.object && e.object.property && e.object.property.name === 'serviceWorker';
    }
    default: return false;
  }
};

const returnsOf = (fn) => {
  if (fn.body.type !== 'BlockStatement') return [fn.body];
  const out = [];
  const walk = (n) => {
    if (!n || typeof n !== 'object') return;
    if (n !== fn && /Function/.test(n.type)) return; // a nested function's returns are its own
    if (n.type === 'ReturnStatement') out.push(n.argument);
    for (const k of Object.keys(n)) {
      if (k === 'loc' || k === 'start' || k === 'end') continue;
      const v = n[k];
      if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v.type === 'string') walk(v);
    }
  };
  walk(fn.body);
  return out;
};

const isFn = (n) => n && /^(ArrowFunctionExpression|FunctionExpression|FunctionDeclaration)$/.test(n.type);

const judgePredicate = (arg, fnsByName) => {
  if (!arg) return 'no predicate';
  if (arg.type === 'StringLiteral' || arg.type === 'TemplateLiteral') {
    const src = arg.type === 'StringLiteral' ? arg.value : arg.quasis.map((q) => q.value.raw).join('${}');
    return /\basync\b|\bawait\b|\.then\(|new Promise|\bfetch\(/.test(src) ? 'string predicate is async' : null;
  }
  let fn = arg;
  if (arg.type === 'Identifier') {
    fn = fnsByName.get(arg.name);
    if (!fn) return `predicate \`${arg.name}\` is not a function defined in this file`;
  }
  if (!isFn(fn)) return 'predicate is not a function literal';
  if (fn.async) return 'predicate is async';
  if (fn.generator) return 'predicate is a generator';
  if (returnsOf(fn).some(promiseLike)) return 'predicate returns a Promise';
  return null;
};

// Every vacuous waitForFunction in one source file: [{ line, why }].
export const vacuousWaitsIn = (code) => {
  const ast = parse(code, { sourceType: 'module', plugins: ['jsx'], errorRecovery: true });
  const fnsByName = new Map();
  const calls = [];
  const walk = (n) => {
    if (!n || typeof n !== 'object') return;
    if (n.type === 'FunctionDeclaration' && n.id) fnsByName.set(n.id.name, n);
    if (n.type === 'VariableDeclarator' && n.id.type === 'Identifier' && isFn(n.init)) fnsByName.set(n.id.name, n.init);
    if ((n.type === 'CallExpression' || n.type === 'OptionalCallExpression')
      && /MemberExpression$/.test(n.callee.type) && n.callee.property && n.callee.property.name === 'waitForFunction') {
      calls.push(n);
    }
    for (const k of Object.keys(n)) {
      if (k === 'loc' || k === 'start' || k === 'end') continue;
      const v = n[k];
      if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v.type === 'string') walk(v);
    }
  };
  walk(ast.program);
  return calls
    .map((c) => ({ line: c.loc.start.line, why: judgePredicate(c.arguments[0], fnsByName) }))
    .filter((f) => f.why);
};

// Every waitForFunction call in a file, vacuous or not (for the count in reports).
export const waitForFunctionCount = (code) => (code.match(/\.waitForFunction\s*\(/g) || []).length;
