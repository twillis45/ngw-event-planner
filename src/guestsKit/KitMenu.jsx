// ─── THE KIT'S "LABEL: CHOICE ⌄" MENU (owner-approved invite renders, frames
// r2-1, r2-5, r3-a2 and r3-b2, 12/4/2026) ─────────────────────────────────────
// One source for every quiet picker line under a swipe card: Looks' Layout,
// Colors, Foil and Finish, and Message's Style. A 44px button opens a menu of
// radio items (Escape closes it, ↑ ↓ move); picking the checked one does nothing.
import { useEffect, useRef, useState } from 'react';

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

/** "Layout: Classic ⌄": a button and its menu of choices, one checked. With
 *  `none`, a value that is no choice (her own words) shows that name instead. */
export default function Menu({ label, options, value, onPick, data, none }) {
  const [open, setOpen] = useState(false);
  const btn = useRef(null);
  const menu = useRef(null);
  const hit = options.find((o) => o.value === value);
  const name = hit ? hit.name : (none || options[0].name);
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
              {o.swatch && <Roles {...o.swatch} />}{o.name}{value === o.value && <span data-sel-mark="" aria-hidden="true"> ✓</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
