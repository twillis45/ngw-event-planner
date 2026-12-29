// ─── THE MONEY SHEETS IN THE DEPTH LOOK (?neu=1; canvas MN3, MN4/MN11, MN5; owner 12/10/2026) ───────────
// Small parts, drawn only behind the flag (the callers render them only when the depth look is on). They
// sit over the app's own fields and numbers and invent none: the keypad types into the same amount field
// (which stays a field, so a desktop keyboard still works), the category keys set the same budget entry the
// select sets, the cut rows are budgetRecovery's own suggestions, and the split tokens are the sheet's own
// people. Words are ink; a pick or a "now" is the blue light, a tradeoff the amber one.
import { PICK_ALL } from './pickAll.js';
import { formatCurrency } from '@app/lib/currency';

const fmt = (n) => formatCurrency(Math.abs(Number(n) || 0));

/** Two letters for a person's token: "Sam Lee" → SL, "Rae" → RA. */
export function initialsOf(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/** The keypad's one rule: what the amount reads after a key, kept to dollars and two cents. */
export function keypadNext(cur, key) {
  const s = String(cur == null ? '' : cur);
  if (key === 'del') return s.slice(0, -1);
  if (key === '.') return s.includes('.') ? s : (s === '' ? '0.' : s + '.');
  if (!/^\d$/.test(key)) return s;
  const next = s === '0' ? key : s + key;
  const [whole, cents] = next.split('.');
  if (whole.length > 7 || (cents != null && cents.length > 2)) return s;
  return next;
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'del'];

/** A 3×4 raised keypad over the amount field (MN3). */
export function PayKeypad({ value, onChange }) {
  return (
    <div className="neu-keypad" role="group" aria-label="Amount keys">
      {KEYS.map((k) => (
        <button key={k} type="button" className="neu-key neu-pad-key" aria-label={k === 'del' ? 'Delete the last digit' : k === '.' ? 'Decimal point' : k}
          onClick={() => onChange(keypadNext(value, k))}>
          {k === 'del'
            ? <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M8 5h11a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H8l-5-7z" /><path d="M12 9.5l5 5M17 9.5l-5 5" /></svg>
            : k}
        </button>
      ))}
    </div>
  );
}

/** The budget entries as raised keys, the picked one pressed with the blue light (MN3 "Category"). */
export function PayCats({ options, value, onPick }) {
  return (
    <div className="neu-cats" role="radiogroup" aria-label="Category">
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={o.value === value} className="neu-key neu-cat" onClick={() => onPick(o.value)}>{o.label}</button>
      ))}
    </div>
  );
}

/**
 * Where you can still cut, as raised keys (MN4, MN11). Picking presses a row in; the running line adds only
 * the savings the app itself priced (a row with no number can be opened but adds nothing), says they are
 * estimates, and changes nothing in the plan.
 */
export function CutRows({ suggestions, over, picks, onPick, renderGo }) {
  const priced = (s) => Number(s.estimatedSavings || s.amount) > 0;
  const total = suggestions.filter((s) => picks.includes(s.id) && priced(s)).reduce((t, s) => t + Number(s.estimatedSavings || s.amount), 0);
  const left = Math.max(0, Math.round(over - total));
  return (
    <div className="neu-cuts" data-neu-cuts>
      <p className="neu-cut-note" data-pick-all>{PICK_ALL}</p>
      <ul className="neu-cut-list">
        {suggestions.map((s) => {
          const can = priced(s);
          const on = can && picks.includes(s.id);
          const trade = s.class === 'tradeoff';
          return (
            <li key={s.id} className={'neu-cut' + (on ? ' is-picked' : '') + (trade ? ' is-tradeoff' : '')} data-neu-cut={s.id}>
              <button type="button" className="neu-cut-pick" data-pick-many="" aria-pressed={can ? on : undefined} disabled={!can} onClick={() => onPick(s.id)}>
                <span className="neu-cut-dot" aria-hidden="true" />
                <span className="neu-cut-body">
                  <span className="neu-cut-t">{s.copy || s.label || s.title}</span>
                  {s.why ? <span className="neu-cut-why">{trade ? <i className="neu-cut-warn" aria-hidden="true" /> : null}{s.why}</span> : null}
                </span>
                {can ? <span className="neu-cut-amt">{'−' + fmt(s.estimatedSavings || s.amount)}</span> : null}
              </button>
              {renderGo ? renderGo(s) : null}
            </li>
          );
        })}
      </ul>
      {picks.length > 0 && total > 0 ? (
        <p className="neu-cut-run" data-neu-cut-run role="status">
          {'Picked: −' + fmt(total)} · {left > 0 ? `still about ${fmt(left)} over` : 'back under'}
        </p>
      ) : null}
      <p className="neu-cut-note">Savings are estimates from your plan. Picking only adds them up; nothing in your plan changes until you do it.</p>
    </div>
  );
}

/** A person's initials token (MN5). */
export function SplitToken({ name, on, label, onClick }) {
  const inner = <span className="neu-tok-i">{initialsOf(name)}</span>;
  if (!onClick) return <span className="neu-tok" role="img" aria-label={name}>{inner}</span>;
  return (
    <button type="button" className="neu-tok neu-tok-btn" aria-pressed={!!on} aria-label={label || name} onClick={onClick}>{inner}</button>
  );
}
