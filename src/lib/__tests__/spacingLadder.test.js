// ─── THE SPACING LADDER IS A RATCHET, NOT A CLEANUP (board, 2026-08-07) ──────
//
// The wide-screen sitting's structural finding: there is a token scale and there
// is no system. `--sp-1…7` = 4/8/12/16/20/24/32 is a clean 4px ladder, and most
// spacing in the stylesheet bypasses it — 272 off-ladder px values across 26
// distinct numbers, with 3, 5, 6, 7, 9, 10, 11, 13, 14, 15, 18, 21, 22, 26, 30
// and 34 all doing structural work. `gap:10px` appears 58 times, `gap:9px` 17,
// and `var(--sp-3)` (12px) is a third value doing the same job.
//
// The board was explicit that a ruled ladder without a gate will not hold,
// because "304 literals did not arrive on purpose" — they accrued one honest
// local decision at a time, which is exactly how this class regrows.
//
// SO THIS IS A RATCHET, NOT A BAN. Rewriting 272 declarations in one pass would
// be a enormous untested visual diff across every surface, and this repo has
// already been bitten three times today by rules that looked right and did
// nothing. The gate freezes the count instead: existing values are grandfathered,
// and the number may only ever go DOWN. The same shape as `gate:cra`, which is
// baselined at 242 of 245 rather than demanding 245.
//
// When you legitimately reduce it, lower BASELINE in the same commit. That is
// the ratchet turning, and it is the only edit to this file that should ever
// be needed.
const fs = require('fs');
const path = require('path');

// The ratified ladder. 0/1/2 are not spacing decisions — they are hairlines,
// resets and optical nudges, and banning them would produce noise, not rigour.
const LADDER = new Set([0, 1, 2, 4, 8, 12, 16, 20, 24, 32, 40, 48, 56, 64, 80]);

// Frozen 2026-08-07 at the board sitting. LOWER THIS, NEVER RAISE IT.
// 2026-09-13: 272 → 271. The occasion-picker's .shelf dropped its
// `margin:0 -20px` bleed + snap-scroll padding when it stopped being a
// horizontal carousel (host report: a mis-tap risk, not a spacing cleanup —
// see styles.css's .shelf comment). One off-ladder declaration removed as a
// side effect of that fix, not a dedicated pass.
// 271 -> 270 on 2026-09-24: the pinned total bar needed to cancel the sheet's
// own bottom inset exactly, and repeating `28px` would have ADDED two
// off-ladder literals. Naming it `--sheet-pad-b` once removed the original too.
// 270 -> 269 on 2026-09-26: .chip's `padding:7px 14px` became
// `7px var(--sp-3)` when the chip and button families were unified on one type
// size and one side padding (owner: "they should match the style of the Copy
// the shopping list button"). 14 is off the ladder and 12 is on it, so the
// unification went DOWNWARD on purpose — matching .chip up to 14 would have
// raised this number for a restyle, which is what the ratchet refuses.
// 269 -> 268 on 2026-11-21: the wrapped .mini row's 10px gap became
// var(--sp-4) (batch 4b CI fix), so each 46px tap area stops stealing from the
// row below it — a tap-floor fix that also happened to land on the ladder.
// 268 -> 266 on 2026-11-21: the dead `.hero.elegant .whytog` rule was deleted
// (rendered nowhere in hostv2/src, src/ or the tests), and with it its
// `padding:3px 10px`, two off-ladder values. A dead-code removal, not a respace.
// 266 -> 264 on 2026-11-21: the unrendered reveal rules .rv-mname
// (`margin:18px 0 0`) and .rv-card-what (`margin-top:14px`) were deleted
// (owner: "Snap + remove dead CSS"). Dead code again, not a respace.
// 264 -> 263 on 11/22/2026 (the Linen theme, owner: "B with the C touches"):
// "OUR PICK" went to 12px tracked caps, and its .decopt-badge padding
// `3px 9px` became `4px 10px` with it; 4 is on the ladder, 3 was not.
// 263 -> 262 on 11/24/2026: .app.has-nextbar's `padding-bottom:calc(84px …)`
// moved into the .app::after spacer's height (it shrank the hero's 100cqh
// first screen). A height, not a spacing value; nothing was respaced.
// 262 -> 260 on 11/29/2026 (wave 1, the shared sheet frame): .sheet-head's
// `padding-bottom:10px` and `margin-bottom:6px` became 8px and 8px, on the ladder.
// 260 -> 259 on 11/29/2026 (type parity, UX_12 §4): the hero verdict's
// `margin:14px 0 0` became 12px, on the ladder.
// 258 -> 256 on 12/6/2026 (the guest's yes says it once): the .inv2.answered
// countdown shrink rules were removed, so the countdown keeps its size.
// 256 -> 253 on 12/26/2026: the dark splash's rules were removed with it.
// 253 -> 248 on 12/31/2026: the choice rows moved to ladder tokens and the "why this pick" tooltip rules were removed.
const BASELINE = 248;

const PROP = /\b(margin|padding|gap|row-gap|column-gap)(-top|-right|-bottom|-left|-block|-inline)?\s*:\s*([^;{}]+)/g;

// Comments quote the very values the gate bans (this one does, above), so they
// are stripped before counting — otherwise the gate fails on its own docs, which
// is a trap this repo has already paid for once.
const stripComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');

const offLadder = (css) => {
  const out = [];
  let m;
  const src = stripComments(css);
  PROP.lastIndex = 0;
  while ((m = PROP.exec(src))) {
    const decl = m[0];
    for (const raw of m[3].match(/-?\d+(?:\.\d+)?px/g) || []) {
      const n = Math.abs(parseFloat(raw));
      // Fractional values are almost always a calc() remainder or a hairline,
      // not a chosen step; only whole pixels are ladder decisions.
      if (Number.isInteger(n) && !LADDER.has(n)) out.push({ decl: decl.slice(0, 60), value: n });
    }
  }
  return out;
};

// ─── AND THE HALF OF THE PROBLEM THE GATE COULD NOT SEE (2026-09-26) ───────
//
// The ratchet above scans styles.css. Measured today, HostShellV2.jsx carries
// 312 MORE off-ladder spacing values in inline `style={{...}}` objects —
// `margin: 6px` x85, `margin: 10px` x48, `gap: 6px` x36, `margin: 14px` x30 —
// and not one of them has ever been counted. The class the board froze in the
// stylesheet has been regrowing in the JSX the whole time, which is exactly
// how it accrued there in the first place: one honest local decision at a time.
//
// Found by measuring a gap rather than reading code. After the Shop sheet's
// action rows were rebuilt, the vertical rhythm read 12 / 12 / 14 / 16, and
// the 14 traced to `style={{ marginTop: 14 }}` on a .fold-btn — overriding
// that element's own `margin: var(--break-section)`, a TOKEN, with a literal.
// The stylesheet was already right; the JSX was overruling it.
//
// SAME RATCHET, SAME REASON. 314 rewrites in one pass is the enormous untested
// visual diff this file's header refuses, so the number is frozen instead and
// may only fall. One came off in the commit that added this gate.
const JSX_BASELINE = 312;   // measured with stripComments applied, as the gate does

const offLadderInline = (src) => {
  const out = [];
  const re = /\b(margin|padding|gap)(?:Top|Right|Bottom|Left|Block|Inline)?\s*:\s*'?(\d+)(?:px)?'?/g;
  let m;
  while ((m = re.exec(stripComments(src)))) {
    const n = Number(m[2]);
    if (!LADDER.has(n)) out.push({ prop: m[1], value: n });
  }
  return out;
};

describe('the JSX cannot reintroduce what the stylesheet gave up', () => {
  test('off-ladder INLINE spacing never increases', () => {
    const jsx = fs.readFileSync(
      path.resolve(__dirname, '../../..', 'hostv2/src/HostShellV2.jsx'), 'utf8',
    );
    const found = offLadderInline(jsx);
    // A rise means a new literal was typed where a token exists. Lower the
    // baseline when you remove one; never raise it to let one in.
    expect(found.length).toBeLessThanOrEqual(JSX_BASELINE);
  });

  test('the inline gate actually bites', () => {
    // Guard against a dead ratchet — the same guard the CSS half carries,
    // because a scanner that silently matches nothing passes forever.
    expect(offLadderInline("style={{ marginTop: 14 }}").length).toBe(1);
    expect(offLadderInline("style={{ marginTop: 'var(--sp-3)' }}").length).toBe(0);
    expect(offLadderInline('style={{ padding: 16 }}').length).toBe(0);
  });
});

describe('spacing sits on the ratified ladder', () => {
  const cssPath = path.resolve(__dirname, '../../..', 'hostv2/src/styles.css');
  const css = fs.readFileSync(cssPath, 'utf8');

  test('off-ladder spacing values never increase', () => {
    const found = offLadder(css);
    // The message carries the worst offenders, because a bare count tells the
    // next person nothing about where to spend the effort.
    const byValue = found.reduce((acc, f) => { acc[f.value] = (acc[f.value] || 0) + 1; return acc; }, {});
    const worst = Object.entries(byValue).sort((a, b) => b[1] - a[1]).slice(0, 6)
      .map(([v, n]) => `${v}px x${n}`).join(', ');
    // NOTE: jest's `expect` takes ONE argument — the message-as-second-arg form
    // is Playwright's, and passing it here throws inside expect() rather than
    // failing the assertion. Learned by doing it. The diagnostic goes in an
    // explicit throw instead, where it is actually readable.
    if (found.length > BASELINE) {
      throw new Error(
        `Off-ladder spacing went UP: ${found.length} vs baseline ${BASELINE}.\n` +
        `Ladder: ${[...LADDER].join(' ')}.\n` +
        `Most common offenders: ${worst}.\n` +
        'Use a ladder value, or a --sp-* token.');
    }
    if (found.length < BASELINE) {
      throw new Error(
        `Off-ladder spacing went DOWN: ${found.length} vs baseline ${BASELINE}.\n` +
        'You reduced it — lower BASELINE in this test to lock the gain in.');
    }
    expect(found.length).toBe(BASELINE);
  });

  test('the gate actually bites (guard against a dead ratchet)', () => {
    // A gate that cannot fail is worse than no gate: it certifies the thing it
    // was meant to catch. Prove the detector on a synthetic sample rather than
    // trusting that it read the real file correctly.
    expect(offLadder('.x{ gap:10px }')).toHaveLength(1);
    expect(offLadder('.x{ margin:9px 20px }')).toHaveLength(1);   // 20 is legal, 9 is not
    expect(offLadder('.x{ padding:16px 24px }')).toHaveLength(0);
    expect(offLadder('.x{ gap:var(--sp-3) }')).toHaveLength(0);
    // and that comments are stripped, since this file quotes banned values
    expect(offLadder('/* gap:10px is banned */ .x{ gap:16px }')).toHaveLength(0);
  });

  test('the ladder itself is the 4px scale the tokens declare', () => {
    // If --sp-* ever drifts off the ladder the gate is measuring one system
    // while the product uses another.
    const tokens = (css.match(/--sp-\d\s*:\s*(\d+)px/g) || [])
      .map((d) => parseInt(d.match(/(\d+)px/)[1], 10));
    expect(tokens.length).toBeGreaterThan(0);
    for (const t of tokens) expect(LADDER.has(t)).toBe(true);
  });
});
