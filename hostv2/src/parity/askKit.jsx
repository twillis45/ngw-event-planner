import React from 'react';
import { rowStatus } from '@app/lib/rowStatus';

// ─────────────────────────────────────────────────────────────────────────────
// PARITY KIT — the locked Studio-Matte ask-surface atoms.
//
// WHY THIS EXISTS: every propose/decision/ask surface was hand-rolling the same
// atoms (eyebrow, big value, grounded "why", accept/change CTA, tier rows) with
// inline spacing. When a Figma board moved, someone re-matched spacing/type on
// each surface BY EYE — that is the piecemeal treadmill (budget number drifted
// 40 vs 44; day-of pencilled its own gaps). This module is ONE definition of the
// type + structure, composed by every surface, so a Figma change lands in one
// place. Density (comfortable hero/sheet vs compact card) is a per-context prop,
// NOT a fork of the atom.
//
// Derived from the two Figma-matched surfaces: budget 344:61 (B1/B2/B3) and
// day-of 331:61 (propose banner). New ask surface → compose these, never
// hand-style. Governs the parity manifest in ./MANIFEST.md.
// ─────────────────────────────────────────────────────────────────────────────

// The locked comfortable rhythm (Figma 344:61 B1): eyebrow→value 6, value→why 14,
// why→cta 20, cta→foot 16. Compact card surfaces (day-of banner) pass smaller gaps.
export const ASK_RHYTHM = { eyebrowToValue: 6, valueToWhy: 14, whyToCta: 20, ctaToFoot: 16 };
export const ASK_COMPACT = { eyebrowToValue: 6, valueToWhy: 6, whyToCta: 8, ctaToFoot: 8 };

// Tone gate — the day-of ruling 331:61 state 3. `solemn` (repast/memorial) leans
// the value serif and mutes the eyebrow; consumers ALSO read tone to drop counts
// and soften verbs. `ok` = a settled/green confirm. Default = boss voice.
const TONE = {
  default: { eyebrow: null, value: 'var(--ink)', serifValue: false },
  ok: { eyebrow: 'var(--ok)', value: 'var(--ink)', serifValue: false },
  steel: { eyebrow: 'var(--steel-soft)', value: 'var(--ink)', serifValue: false },
  solemn: { eyebrow: 'var(--muted)', value: 'var(--ink)', serifValue: true },
};
const toneOf = (t) => TONE[t] || TONE.default;

// nowrap: `.hc-row` wraps, and a wrapping COLUMN sizes its one line to its widest item's max-content, so at 188px (200% zoom) the options list stood wider than the card (measured 161 in a 112 box).
export function AskColumn({ children, style }) {
  return (
    <div className="hc-row" style={{ flexDirection: 'column', flexWrap: 'nowrap', alignItems: 'stretch', gap: 0, ...style }}>
      {children}
    </div>
  );
}

// The small caps label above the value ("A number to plan around", "Now").
export function Eyebrow({ children, tone = 'default', style }) {
  const c = toneOf(tone).eyebrow;
  return <span className="of" style={{ ...(c ? { color: c } : null), ...style }}>{children}</span>;
}

// The big grounded value — budget number, day-of clock. One type scale (44/750/-.03em),
// serif-leaning under a solemn tone. Optional muted suffix ("Typical", "PM").
// Motion #7 (host ruling 2026-07-23): a BigValue never teleports — when the SAME
// mounted value changes (a settle re-sizing the plan), the numeric part ticks to
// the new truth over 380ms in tabular-nums. Non-numeric children pass through
// untouched; reduced-motion snaps.
function useTickedValue(children) {
  const [disp, setDisp] = React.useState(children);
  const prevRef = React.useRef(children);
  React.useEffect(() => {
    const prev = prevRef.current; prevRef.current = children;
    if (prev === children) { setDisp(children); return; }
    const parse = (v) => {
      if (typeof v === 'number') return { n: v, pre: '', post: '', comma: false };
      if (typeof v !== 'string') return null;
      const m = v.match(/^([^0-9-]*)(-?[\d,]+)(.*)$/);
      if (!m) return null;
      const n = Number(m[2].replace(/,/g, ''));
      return Number.isFinite(n) ? { n, pre: m[1], post: m[3], comma: m[2].includes(',') } : null;
    };
    const a = parse(prev), b = parse(children);
    const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!a || !b || a.n === b.n || reduced) { setDisp(children); return; }
    const t0 = performance.now(); let raf;
    const step = (t) => {
      const p = Math.min(1, (t - t0) / 380), e = 1 - Math.pow(1 - p, 3);
      const r = Math.round(a.n + (b.n - a.n) * e);
      setDisp(p < 1 ? b.pre + (b.comma ? r.toLocaleString() : String(r)) + b.post : children);
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [children]);
  return disp;
}

// valueProps: attributes for the figure itself (a hook the stylesheet can key on).
export function BigValue({ children, suffix, tone = 'default', gap = ASK_RHYTHM.eyebrowToValue, style, valueProps }) {
  const t = toneOf(tone);
  const disp = useTickedValue(children);
  return (
    <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginTop: gap }}>
      <span {...valueProps} style={{
        // 1.08, not 1: word stars wrap ("No place picked yet") and at 44px a unit
        // line box gives wrapped lines zero leading and lets descenders collide
        // with the guide voice below (hero/voice overlap audit, 2026-07-28).
        // Type parity (UX_12 §4, 11/29/2026): the big figure is a token, 44 on
        // a phone and 52 from 1024, weight 800, sans (no serif value any more).
        fontSize: 'var(--t-figure)', fontWeight: 800, letterSpacing: '-.02em', lineHeight: 1.08,
        fontVariantNumeric: 'tabular-nums',
        color: t.value, ...style,
      }}>{disp}</span>
      {suffix ? <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--muted)' }}>{suffix}</span> : null}
    </div>
  );
}

// The EDITABLE BigValue — the same locked scale (44/750/-.03em) as the display
// atom, as a number input for count steppers (host "feels unbalanced", 2026-07-22
// W6). Width tracks the digits; suffix matches BigValue's. The locked 44 is
// already guarded by check-parity's BigValue rule; keep the scale HERE only.
export function BigValueInput({ value, onChange, onFocus, onCommit, suffix, ariaLabel, style }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'baseline', gap: 10 }}>
      <input className="bigval-input" type="number" inputMode="numeric" min="1" aria-label={ariaLabel}
        value={value} onChange={onChange} onFocus={onFocus}
        onKeyDown={(e) => { if (e.key === 'Enter' && onCommit) onCommit(); }}
        onBlur={onCommit}
        style={{
          fontSize: 'var(--t-figure)', fontWeight: 800, letterSpacing: '-.02em', lineHeight: 1.08,
          color: 'var(--ink)', background: 'none', border: 'none', padding: 0,
          width: Math.max(2, String(value ?? '').length) + 'ch', textAlign: 'center',
          fontVariantNumeric: 'tabular-nums', ...style,
        }} />
      {suffix ? <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--muted)' }}>{suffix}</span> : null}
    </span>
  );
}

// The guide voice — Newsreader italic (Figma 344:61 B3). An instruction/reassurance,
// not a fact. Keep it honest: never promise capability the engine lacks.
// Default gap is the value→why rhythm: the guide voice almost always sits under a
// BigValue, and the old eyebrowToValue default (6) put it inside the 44px star's
// descenders (hero/voice overlap audit, 2026-07-28). The two sites where it follows
// an eyebrow/heading instead pass gap={ASK_RHYTHM.eyebrowToValue} explicitly.
export function GuideLine({ children, gap = ASK_RHYTHM.valueToWhy, style }) {
  return (
    <p style={{ margin: `${gap}px 0 0`, fontFamily: 'var(--sans)', fontStyle: 'normal', fontSize: 'var(--t-input)', color: 'var(--ink-soft)', ...style }}>
      {children}
    </p>
  );
}

// The grounded "why" — sans reasoning (`.grounding`). Configurable gap so a compact
// card can tighten it without forking the atom.
export function Grounding({ children, gap = ASK_RHYTHM.valueToWhy, style }) {
  return <p className="grounding" style={{ margin: `${gap}px 0 0`, ...style }}>{children}</p>;
}

// The accept/change row — primary CTA + optional secondary. `gap` = distance above.
// `keyColumn` (owner 12/24/2026, one lit key): the hero's keys stand in ONE column, the lit key first and the quiet keys under it (the CSS reads [data-key-column]).
export function CtaRow({ children, gap = ASK_RHYTHM.whyToCta, style, keyColumn = false }) {
  return <div {...(keyColumn ? { 'data-key-column': '' } : null)} style={{ display: 'flex', gap: 'var(--sp-2)', alignItems: 'center', ...(keyColumn ? { flexDirection: 'column' } : null), marginTop: gap, ...style }}>{children}</div>;
}

// SettledRow — the fold-behind-Change atom. A single SETTLED choice (one value,
// ≥3 options or wrapping chips) collapses to one hairline row: label left, the
// current value + chevron right; tapping (onOpen) reveals the real picker, which
// the consumer renders when its section flag is set. Binary toggles and active
// "decide it now" surfaces stay inline — see parity/MANIFEST "Fold-behind-Change".
// The chevron IS the change affordance (no redundant "Change" word), matching the
// budget/vendors/food disclosure rows already live. `tone='ok'` greens a resolved
// value. Composes the same .fstat hairline treatment those rows use.
// Its color is the one row-status reader's (owner, 11/24/2026): tone 'ok' is
// settled, anything else open; styles.css colors by data-status.
export function SettledRow({ label, value, onOpen, tone = 'default', style }) {
  return (
    <button className="fstat" onClick={onOpen} style={{ borderTop: '1px solid var(--line)', borderBottom: '1px solid var(--line)', ...style }}>
      <span className="fstat-l">{label}</span>
      <span className="fstat-v" data-status={rowStatus({ settled: tone === 'ok' })}>{value}<span className="fstat-chev" aria-hidden="true">›</span></span>
    </button>
  );
}

// SettledCard — the section-level fold. Where SettledRow collapses a single
// settled value to one hairline row, SettledCard collapses a whole settled
// MULTI-FIELD section (a stay form, an airport pick, a transport call) into one
// two-line summary card: title (the chosen thing) over a muted detail line, with
// the change chevron on the right. Tapping (onOpen) reveals the real form, which
// the consumer renders when its section flag is set — same loop as SettledRow.
// Used by the travel roster sheets (lodging/air/ground): the settings fold, the
// roster stays. `tone='ok'` greens the title. See MANIFEST "Fold-behind-Change".
export function SettledCard({ title, sub, action, onOpen, tone = 'default', style }) {
  const tc = tone === 'ok' ? 'var(--ok)' : 'var(--ink)';
  return (
    <button className="settled-card" onClick={onOpen} style={style}>
      <span className="settled-card-main">
        <span className="settled-card-title" style={{ color: tc }}>{title}</span>
        {sub ? <span className="settled-card-sub">{sub}</span> : null}
      </span>
      <span className="settled-card-end">
        {action ? <span className="settled-card-action">{action}</span> : null}
        <span className="fstat-chev" aria-hidden="true">›</span>
      </span>
    </button>
  );
}

// OptionList — the calm OPEN-picker idiom. Where SettledRow/SettledCard fold a
// SETTLED choice to a value line, an OPEN single-value picker (or an active
// add-flow) renders as a quiet vertical radio-list: a hairline row per option,
// a dot that fills on the selected one, hairline dividers between. This replaces
// the horizontal `.chip`/`.pill-grid` pill clusters (the "wall of pills"). Each
// option is { label, value?, sub? } — value defaults to label. `onPick(value)`.
export function OptionList({ options, value, onPick, ariaLabel, style }) {
  return (
    <div className="optlist" role="radiogroup" aria-label={ariaLabel} style={style}>
      {(options || []).map((o) => {
        const val = o.value !== undefined ? o.value : o.label;
        const sel = val === value;
        return (
          <button key={String(val)} type="button" className={'optrow' + (sel ? ' on' : '')}
            role="radio" aria-checked={sel} onClick={() => onPick(val)}>
            <span className="optdot" aria-hidden="true" />
            <span className="optlabel">{o.label}</span>
            {o.sub ? <span className="optsub">{o.sub}</span> : null}
          </button>
        );
      })}
    </div>
  );
}

// A full-width selectable tier row (Figma 344:61 B3) — label left, amount right,
// selected highlight, our-pick dot. amount omitted → label-only row.
export function TierRow({ label, amount, selected, pick, onClick, ariaLabel }) {
  return (
    <button className="tier-row" aria-pressed={!!selected} aria-label={ariaLabel} onClick={onClick} style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10,
      padding: '13px 16px', borderRadius: 'var(--r-md)', width: '100%', textAlign: 'left',
      border: '1px solid ' + (selected ? 'var(--steel-soft)' : 'var(--line)'),
      background: selected ? 'var(--steel-tint)' : 'transparent',
      color: 'var(--ink)', font: 'inherit', cursor: 'pointer',
    }}>
      <span style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
        {pick && <span aria-hidden="true" className="tier-pick-dot" style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--steel-soft)', flexShrink: 0 }} />}
        <span style={{ fontWeight: 650 }}>{label}</span>
        {pick && <span className="of" style={{ color: 'var(--muted)' }}>· our pick</span>}
      </span>
      {amount != null && <span style={{ fontWeight: 750, fontVariantNumeric: 'tabular-nums', flexShrink: 0 }}>{amount}</span>}
    </button>
  );
}
