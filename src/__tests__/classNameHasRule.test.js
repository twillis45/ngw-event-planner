// ─── CLASSNAME SOURCE-OF-TRUTH — every class the shell writes must be styled ──
//
// Todd (2026-08-01), after the CTA inventory found `cta stay` on three buttons
// with no `.stay` rule anywhere: "gate it." This is the SECOND time the same bug
// shipped — `cta big` did it in July for the three biggest moments in the app,
// was caught by hand, and fixed by hand. Twice is systemic. A hand audit found
// this one; a hand audit will miss the third.
//
// The failure mode is silent by construction: CSS drops a selector that matches
// nothing, React renders the className regardless, and the button quietly
// becomes its base style. Nothing errors. Nothing looks broken. The variant
// simply never existed.
//
// THE GATE: a class the shell writes must appear in at least one selector.
// That is the whole rule, and it is unambiguous — it catches both historical
// bugs and cannot produce a false positive.
//
// WHAT THIS DELIBERATELY DOES NOT CHECK, and why:
//
// The same audit flagged `.confrow` as a scope risk — it is styled only under
// `.hero.elegant`, so used anywhere else it renders as a browser default. The
// obvious second check is "every class must be reachable without an ancestor."
// That was written, run, and removed: it flags ~20 legitimate classes
// (`.nb-label`, `.p-row`, `.sv-meta`, `.wl`/`.wn`/`.ww`, `.nr-l`/`.nr-r`)
// because **descendant-scoping is the house style here**, not an anomaly.
//
// `.confrow` is not unusual in SHAPE. It is only risky if it is used outside
// its parent — and whether it is cannot be answered from the stylesheet. The
// hero className is composed at runtime from `elegantMode`, so that question
// needs the surface driven, not a regex. Encoding it here would mean a
// twenty-entry registry that nobody prunes, and a registry nobody prunes stops
// being evidence.
//
// An earlier near-miss is worth recording for whoever widens this: `.frow`,
// `.line` and `.fstat` all LOOKED like compound-only classes and were not —
// each has a real bare rule. A checker that treats `.frow.dragging` as proof
// that `.frow` is styled reports a clean sheet on a broken one, which is the
// same shortcut that would have hidden `.stay`.

import fs from 'fs';
import path from 'path';

const HOSTV2 = path.join(__dirname, '..', '..', 'hostv2', 'src');
// ── EVERY hostv2 FILE THAT WRITES CLASS NAMES, NOT JUST THE BIG ONE ───────
// This read HostShellV2.jsx alone. When ~90 lines of the must-have control
// were extracted to MustHaves.jsx on 2026-10-02, two things happened at once:
// `lodge-req` stopped being seen (so it reported as "fixed but still listed",
// which is what caught this), and the new file's own class names — including
// one with no CSS rule at all — became invisible to the gate entirely.
// A sweep scoped to one file silently stops covering anything that moves out
// of it, and extraction is exactly the refactor that moves things out.
// The Day moved to DayPage.jsx (Wave 3, 12/1/2026): its class names come with it.
const JSX_FILES = ['HostShellV2.jsx', 'MustHaves.jsx', 'DayPage.jsx'].map((f) => path.join(HOSTV2, f));
const CSS = path.join(HOSTV2, 'styles.css');
// The shopping list's own sheet (shopping package, 12/4/2026), kept apart from
// styles.css so it merges beside the shell work. Its rules count here too.
// shellLists.css holds the shared sheet-list rows (sl, sl-row) the shopping
// list's Share and Prices sheets reuse.
// The depth look's own sheets (?neu=1, 12/8/2026): neu.css and neu-money.css hold the rules for the class names the
// shell writes only behind the flag (meta-dot on The Day's walk, 12/9). Their rules count here too.
// neu-shop.css holds the depth look's shopping rules (the ni-/nsh-/ns- classes behind ?neu=1).
// Every other stylesheet in hostv2/src counts too (12/24/2026): the list above had
// grown stale (the depth look split into ~70 neu-*.css files), so 163 classes with
// real rules read as phantoms. Reading the directory means a new sheet is seen the
// day it lands, with no list to forget.
const EXTRA_CSS = fs.readdirSync(HOSTV2)
  .filter((f) => f.endsWith('.css') && f !== 'styles.css')
  .sort()
  .map((f) => path.join(HOSTV2, f))
  // The splash's stylesheet is written in splash.js: one source for index.html's first paint and the app (12/26/2026).
  .concat(path.join(HOSTV2, 'splash.js'));

// ── Classes that are styled somewhere this test cannot see, or are not style
//    hooks at all. Grown ONLY with a reason — an entry here is a promise that
//    the class is doing something real.
const NOT_STYLE_HOOKS = new Set([
  // Structural/no-op tokens React or the DOM consumes directly.
  'sr-only',
]);

// ── BASELINE: phantoms already shipping when this gate landed (2026-08-01).
//
//    The gate is introduced GREEN so it can land beside a parallel session's
//    work without breaking their build — but it is shrink-only. Two assertions
//    hold the line: nothing new may join this list, and an entry that stops
//    being a phantom must be REMOVED from it. Delete the className, delete the
//    line here, and the baseline gets smaller. It cannot grow.
//
//    The hand audit found ONE of these (`stay`). The other seven are why this
//    file exists.
//    FIXED 2026-08-02 — `stay` removed from this list. It was 3 literal
//    `className="cta stay"` sites plus a FOURTH the inventory missed:
//    `className={'cta' + (isSettle ? ' stay' : '')}` at ~6718, which is inside a
//    braced expression and therefore inside this file's deliberate harvesting gap.
//    All four now render a plain `.cta`, which is what they already looked like.
const KNOWN_PHANTOMS = new Set([
  'cvb-brief',     // 1 use
  'draft-body',    // 1 use
  'latercard',     // 1 use
]);

// ─────────────────────────────────────────────────────────────────────────────

/**
 * Every class token the JSX writes from an UNAMBIGUOUS position:
 *   className="a b"        — a plain attribute
 *   className={`a ${x} b`} — the static segments of a template literal
 *
 * DELIBERATE GAP: string literals inside a general braced expression
 * (`className={cond ? 'a' : 'b'}`) are NOT harvested. A first cut did harvest
 * them and reported 30 phantoms, of which 28 were noise — comparison operands
 * (`mode === 'Plan'`), enum values, and dynamic prefixes. A gate that cries
 * wolf gets muted, and a muted gate is worse than none.
 *
 * Both historical bugs this test exists for — `cta stay` and `cta big` — were
 * plain string attributes, so the tight scope still covers the real failure
 * mode. If a phantom ever ships from a ternary, widen this and pay the noise
 * cost then, with the evidence in hand.
 */
function classNamesWrittenBy(source) {
  const tokens = new Set();
  const add = (raw) => raw
    .split(/\s+/)
    .filter(Boolean)
    // A trailing hyphen is a dynamic prefix — `rv-${kind}` leaves `rv-` once
    // the hole is removed. That is a computed class, not a phantom.
    .filter((t) => !t.endsWith('-'))
    .filter((t) => /^[a-z][\w-]*$/.test(t))
    .forEach((t) => tokens.add(t));

  const plain = /className="([^"{}]*)"/g;
  let m;
  while ((m = plain.exec(source)) !== null) add(m[1]);

  const tpl = /className=\{`([^`]*)`\}/g;
  while ((m = tpl.exec(source)) !== null) add(m[1].replace(/\$\{[^}]*\}/g, ' '));

  return tokens;
}

/** Every selector in the stylesheet, comments and at-rule preludes removed. */
function selectorsIn(css) {
  const noComments = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const out = [];
  // Everything between a block boundary and the next `{` is a selector list.
  const re = /(^|[}{;])\s*([^{}@;]+?)\s*\{/g;
  let m;
  while ((m = re.exec(noComments)) !== null) {
    m[2].split(',').forEach((s) => {
      const sel = s.trim();
      if (sel) out.push(sel);
    });
  }
  return out;
}

function isMentionedAnywhere(cls, selectors) {
  const escaped = cls.replace(/[-[\]{}()*+?.,\\^$|#]/g, '\\$&');
  const anywhere = new RegExp(`\\.${escaped}(?![\\w-])`);
  return selectors.some((sel) => anywhere.test(sel));
}

// ─────────────────────────────────────────────────────────────────────────────

describe('className source of truth — hostv2', () => {
  const jsx = JSX_FILES.map((f) => fs.readFileSync(f, 'utf8')).join('\n');
  const css = [CSS, ...EXTRA_CSS].map((f) => fs.readFileSync(f, 'utf8')).join('\n');
  const written = [...classNamesWrittenBy(jsx)].filter((c) => !NOT_STYLE_HOOKS.has(c));
  const selectors = selectorsIn(css);

  it('reads both source files and finds real content', () => {
    // Guards the guard: a regex that silently matches nothing would make every
    // assertion below vacuously pass.
    expect(written.length).toBeGreaterThan(50);
    expect(selectors.length).toBeGreaterThan(200);
    expect(written).toContain('cta');
    expect(selectors.some((s) => s.trim() === '.cta')).toBe(true);
  });

  const phantoms = written.filter((c) => !isMentionedAnywhere(c, selectors));

  it('no NEW class ships without a rule', () => {
    // A phantom renders as its base style and signals nothing. Delete the
    // token, or add the rule in the SAME change that adds the className.
    const added = phantoms.filter((c) => !KNOWN_PHANTOMS.has(c)).sort();
    expect({ added }).toEqual({ added: [] });
  });

  it('the phantom baseline only shrinks', () => {
    // An entry that is no longer a phantom has been fixed — take it out, so the
    // list keeps telling the truth about what is left. A baseline nobody prunes
    // stops being a baseline and becomes a permission slip.
    const fixedButStillListed = [...KNOWN_PHANTOMS]
      .filter((c) => !phantoms.includes(c))
      .sort();
    expect({ fixedButStillListed }).toEqual({ fixedButStillListed: [] });
  });
});
