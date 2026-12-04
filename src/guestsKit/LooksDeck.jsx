// ─── THE LOOKS DECK (owner-approved invite renders, frames r2-1, r2-3 and R8,
// 12/4/2026) ──────────────────────────────────────────────────────────────────
// Design this page's colors, as the invite card itself: the guest's own page
// wearing each look, swiped side to side, opening on the look she has. It
// replaces the Colors and Arrange pickers.
//   - the order, the card it opens on, what each card wears and the page dots
//     are lib/inviteLooks's (the dots stop at 7);
//   - under the card: the look's name, then ‹ the dots ›, then "Layout:
//     Classic ⌄", on a palette with more than one arrangement "Colors: As
//     designed ⌄" (ARRANGE STAYS, coordinator 12/4/2026: its arrangements as
//     lib/inviteLooks gives them, each row a swatch and a name; on her own look a pick saves,
//     on another it is tried on with the card), on a paper "Foil: On ⌄"
//     (round 2b, coordinator 12/4/2026: On, Off; tried on and saved the same
//     way, shown only on paper cards), and "See them all" (a grid
//     sheet: a tap moves the deck there and closes it);
//   - EVERY SWIPE HAS A TAP (UX_12): ‹ and › step one look; on a keyboard (the
//     iPad's), ← and → step and Enter uses the look shown;
//   - one lit button, "Use <look>", only while the card is not her look; on
//     her look the line says it is on her invite. Nothing is saved until Use:
//     the card is a look tried on, handed to the frame under its own id.
// Saves go through the page's put (lib/inviteDesign inviteDesignEdit) only.
import { useEffect, useMemo, useRef, useState } from 'react';
import { inviteLooks, lookIndexFor, lookColors, lookDots, lookArrangements, lookFoils, lookFinishes, sameLook } from '@app/lib/inviteLooks';
import { parseInviteStyle } from '@app/lib/inviteTone';
import { INVITE_LAYOUTS } from '@app/lib/inviteDesign';
import InvitePreview from './InvitePreview.jsx';
import Sheet from './Sheet.jsx';
import useSwipeStep from './useSwipeStep.js';

const typingIn = (n) => !!n && (n.tagName === 'INPUT' || n.tagName === 'TEXTAREA' || n.tagName === 'SELECT' || n.isContentEditable);

function Tile({ paper, ink, accent, line }) {
  return (
    <svg className="lk-sw" viewBox="0 0 60 44" aria-hidden="true">
      <rect x="0.5" y="0.5" width="59" height="43" rx="6" fill={paper} stroke={line || ink} />
      <rect x="10" y="12" width="40" height="5" rx="2.5" fill={ink} />
      <rect x="16" y="22" width="28" height="3" rx="1.5" fill={ink} opacity=".55" />
      <rect x="18" y="30" width="24" height="7" rx="3.5" fill={accent} />
    </svg>
  );
}

/** An arrangement's three roles: its paper, with its words and its accent on it. */
function Roles({ paper, ink, accent }) {
  return (
    <svg className="lk-roles" viewBox="0 0 34 22" aria-hidden="true">
      <rect x="0.5" y="0.5" width="33" height="21" rx="4" fill={paper} stroke={ink} strokeOpacity=".35" />
      <rect x="6" y="6" width="14" height="4" rx="2" fill={ink} />
      <rect x="6" y="13" width="22" height="4" rx="2" fill={accent} />
    </svg>
  );
}

/** "Layout: Classic ⌄": a button and its menu of choices, one checked. */
function Menu({ label, options, value, onPick, data }) {
  const [open, setOpen] = useState(false);
  const btn = useRef(null);
  const menu = useRef(null);
  const name = (options.find((o) => o.value === value) || options[0]).name;
  useEffect(() => {
    if (!open) return undefined;
    const first = menu.current && menu.current.querySelector('[aria-checked="true"]');
    if (first) first.focus();
    const away = (e) => { if (menu.current && !menu.current.contains(e.target) && btn.current && !btn.current.contains(e.target)) setOpen(false); };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [open]);
  const close = () => { setOpen(false); if (btn.current) btn.current.focus(); };
  return (
    <div className="lk-menuwrap">
      <button ref={btn} className="lk-menubtn" {...{ [data]: true }} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {label}: {name} <span aria-hidden="true">⌄</span>
      </button>
      {open && (
        <div ref={menu} className="lk-menu" role="menu" aria-label={label}
          onKeyDown={(e) => {
            if (e.key === 'Escape') { e.stopPropagation(); close(); return; }
            if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
            e.preventDefault(); e.stopPropagation();
            const items = [...menu.current.querySelectorAll('[role="menuitemradio"]')];
            const i = items.indexOf(document.activeElement);
            items[(i + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length].focus();
          }}>
          {options.map((o) => (
            <button key={o.value} role="menuitemradio" aria-checked={value === o.value} onClick={() => { close(); if (value !== o.value) onPick(o.value); }}>
              {o.swatch && <Roles {...o.swatch} />}{o.name}{value === o.value && <span aria-hidden="true"> ✓</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

const LAYOUTS = INVITE_LAYOUTS.map(([value, name]) => ({ value, name }));

export default function LooksDeck({ ev, put, height }) {
  const looks = useMemo(() => inviteLooks(ev), [ev]);
  const current = lookIndexFor(looks, ev.inviteStyle);
  // The card shown, held by its look, not its place: using a look can take an
  // older plan's own first card out of the list, and the deck stays on the look.
  const [want, setWant] = useState(() => looks[current].value);
  const [all, setAll] = useState(false);
  const n = looks.length;
  const exact = looks.findIndex((l) => l.value === want);
  const shown = exact >= 0 ? exact : lookIndexFor(looks, want);
  const goTo = (i) => setWant(looks[Math.min(n - 1, Math.max(0, i))].value);
  const go = (d) => goTo(shown + d);
  const { dx, handlers } = useSwipeStep(go);
  // The card wears the arrangement she picked for it, else its own.
  const card = looks[shown];
  const w = parseInviteStyle(want), c = parseInviteStyle(card.value);
  // A palette's arrangement or a paper's foil rides on its own card.
  const keyed = (k) => k === 'palette' || k === 'paper';
  const look = keyed(c.kind) && w.kind === c.kind && w.key === c.key ? { ...card, value: want } : card;
  const hers = sameLook(look.value, ev.inviteStyle);
  const st = parseInviteStyle(ev.inviteStyle);
  const ownPalette = keyed(c.kind) && st.kind === c.kind && st.key === c.key;
  const arrangements = lookArrangements(look.value);
  const foils = lookFoils(look.value);
  const finishes = lookFinishes(look.value);
  const pickColors = (v) => { setWant(v); if (ownPalette) put({ inviteStyle: v }); };
  const layout = ev.inviteLayout === 'glance' ? 'glance' : 'classic';
  const use = () => put({ inviteStyle: look.value });

  // ← → step, Enter uses the look shown: from the page, never from a field,
  // a button (Enter is its own) or a sheet over it.
  const keys = useRef(null);
  keys.current = (e) => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    const a = document.activeElement;
    if (typingIn(a) || document.querySelector('.gk-sheet') || (a && a.closest && a.closest('[role="menu"]'))) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
    else if (e.key === 'Enter' && !hers && !(a && a.closest && a.closest('button, a'))) { e.preventDefault(); use(); }
  };
  useEffect(() => {
    const on = (e) => keys.current(e);
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, []);

  const peek = (i) => {
    if (i < 0 || i >= n) return <div className="lk-peek" aria-hidden="true" />;
    const c = lookColors(ev, looks[i].value);
    return <div className="lk-peek" aria-hidden="true" data-peek={looks[i].value} style={{ background: c.paper, borderColor: c.line }} />;
  };

  return (
    <section className="lk" aria-roledescription="carousel" aria-label="Looks" data-looks-deck>
      <div className="lk-stage" {...handlers}>
        <div className="lk-row" style={dx ? { transform: `translateX(${dx}px)`, transition: 'none' } : undefined}>
          {peek(shown - 1)}
          <div className="lk-card" role="group" aria-roledescription="slide" aria-label={`${look.name}, ${shown + 1} of ${n}`} data-look={look.value}>
            <InvitePreview ev={ev} look={look.value} height={height} bare />
            <div className="lk-grip" aria-hidden="true" />
          </div>
          {peek(shown + 1)}
        </div>
      </div>
      <p className="lk-name" aria-live="polite" data-look-name>{look.name}</p>
      <div className="lk-nav">
        <button className="lk-arrow" aria-label="Previous look" disabled={shown === 0} onClick={() => go(-1)}>‹</button>
        <span className="lk-dots" aria-hidden="true" data-look-dots>
          {lookDots(n, shown).map((i) => <span key={i} className={'lk-dot' + (i === shown ? ' on' : '')} />)}
        </span>
        <button className="lk-arrow" aria-label="Next look" disabled={shown === n - 1} onClick={() => go(1)}>›</button>
      </div>
      <div className="lk-menus">
        <Menu label="Layout" data="data-layout-menu" options={LAYOUTS} value={layout} onPick={(v) => put({ inviteLayout: v })} />
        {arrangements.length > 1 && <Menu label="Colors" data="data-colors-menu" options={arrangements} value={look.value} onPick={pickColors} />}
        {foils.length > 0 && <Menu label="Foil" data="data-foil-menu" options={foils} value={look.value} onPick={pickColors} />}
        {finishes.length > 0 && <Menu label="Finish" data="data-finish-menu" options={finishes} value={look.value} onPick={pickColors} />}
        <button className="link" data-see-all aria-haspopup="dialog" onClick={() => setAll(true)}>See them all</button>
      </div>
      {!hers
        ? <button className="primary" data-use-look onClick={use}>Use {look.name}</button>
        : <p className="fine lk-inuse" data-look-in-use>{look.name} is on your invite. Anyone who has your link sees a change the next time they open it.</p>}
      {all && (
        <Sheet label="All looks" onDone={() => setAll(false)}>
          <div className="grabber" aria-hidden="true" />
          <div className="sheethead"><h2>All looks</h2><button className="link" onClick={() => setAll(false)}>Done</button></div>
          <div className="lk-grid" data-looks-grid>
            {looks.map((l, i) => (
              <button key={l.value || 'today'} className="lk-tile" data-look-tile={l.value} aria-current={i === current ? 'true' : undefined}
                aria-label={l.name + (i === current ? ', on your invite' : '')} onClick={() => { goTo(i); setAll(false); }}>
                <Tile {...lookColors(ev, l.value)} />
                <span className="lk-tname">{l.name}</span>
                {i === current && <span className="lk-check" aria-hidden="true">✓</span>}
              </button>
            ))}
          </div>
        </Sheet>
      )}
    </section>
  );
}
