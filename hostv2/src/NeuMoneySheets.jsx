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
 * Where you can still cut, as raised keys (MN4, MN11). A row that is a shopping-list line (skipId) is picked to
 * skip that line, stays pressed, and picked again brings it back (owner 12/29); any other row is opened by its
 * own go button. The running line adds the picked rows and says what the plan is still over.
 */
export function CutRows({ suggestions, over, out, skipped, onPick, renderGo }) {
  const isOn = (s) => !!(s.skipId && (skipped || {})[s.skipId]);
  const total = suggestions.filter(isOn).reduce((t, s) => t + Number(s.estimatedSavings), 0);
  const left = Math.max(0, Math.round(over));
  return (
    <div className="neu-cuts" data-neu-cuts>
      {suggestions.some((s) => s.skipId) ? <p className="neu-cut-note" data-pick-all>{PICK_ALL}</p> : null}
      <ul className="neu-cut-list">
        {suggestions.map((s, i) => {
          const can = !!s.skipId;
          const on = isOn(s);
          const amount = Number(s.estimatedSavings || s.amount);
          const trade = s.class === 'tradeoff';
          return (
            <li key={s.id} className={'neu-cut' + (on ? ' is-picked' : '') + (trade ? ' is-tradeoff' : '')} data-neu-cut={s.id}>
              <button type="button" className="neu-cut-pick" data-pick-many="" aria-pressed={can ? on : undefined} disabled={!can} onClick={() => onPick(s, i)}>
                <span className="neu-cut-dot" aria-hidden="true" />
                <span className="neu-cut-body">
                  <span className="neu-cut-t">{s.copy || s.label || s.title}</span>
                  {s.why ? <span className="neu-cut-why">{trade ? <i className="neu-cut-warn" aria-hidden="true" /> : null}{s.why}</span> : null}
                </span>
                {amount > 0 ? <span className="neu-cut-amt">{'−' + fmt(amount)}</span> : null}
              </button>
              {renderGo ? renderGo(s) : null}
            </li>
          );
        })}
      </ul>
      {total > 0 ? (
        <p className="neu-cut-run" data-neu-cut-run role="status">
          {'Skipped: −' + fmt(total)}{over > 0 ? ` · now about ${fmt(left)} over` : out ? '' : ' · back under your budget'}
        </p>
      ) : null}
      <p className="neu-cut-note">Savings are estimates from your plan.{suggestions.some((s) => s.skipId) ? ' Skipping an item takes it off your list. Tap it again to bring it back.' : ''}</p>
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
