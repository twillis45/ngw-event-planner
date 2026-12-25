// ─── THE ONE RENAME FIELD (owner, 11/24/2026, renders 4a, 4b, 12a) ──────────
// Every place she names her event uses this one field: the board's title
// (long press on touch, double-click on a desktop, or "Name it" while the name
// is a placeholder), the events sheet's Rename on the current event, and the
// invite step's "What do you call it?". One field, so the three cannot drift.
//
//   mode 'title'  — in place of the title, the text selected; Done saves.
//   mode 'sheet'  — in place of the events sheet's row; Save, and Cancel.
//   mode 'invite' — the invite check's ask: empty, the current name as its
//                   placeholder; "Save the name". Always open, so no cancel.
//
// Escape, or leaving the field without a change, cancels (title and sheet).
// A changed field that loses focus stays open: nothing she typed is lost.
import { useEffect, useRef, useState } from 'react';
import { whyOff, WhyOff } from './whyOff.jsx';

// What the lit key says while it waits: the invite check's own line (InvitePage), one sentence for it.
const NAME_PLAIN_WHY = 'Give it its own name, not just the kind of event.';

export default function EventNameField({ name, onSave, onCancel, mode = 'title', label = 'Event name', saveLabel = 'Done', lit = false, isPlain = null }) {
  const open = mode !== 'invite';
  const [value, setValue] = useState(open ? String(name || '') : '');
  const ref = useRef(null);
  useEffect(() => {
    if (!open || !ref.current) return;
    ref.current.focus();
    ref.current.select();
  }, [open]);
  const next = value.trim();
  const changed = !!next && next !== String(name || '').trim();
  const save = (e) => {
    if (e) e.preventDefault();
    if (!next) return;
    if (open && !changed) { if (onCancel) onCancel(); return; }
    onSave(next);
  };
  return (
    <form className={'evname evname-' + mode + (lit ? ' evname-lit' : '')} data-rename={mode} onSubmit={save}>
      <input ref={ref} className="field evname-in" name="evname" value={value} aria-label={label}
        placeholder={open ? undefined : String(name || '')} autoComplete="off" enterKeyHint="done"
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key !== 'Escape' || !onCancel) return;
          e.preventDefault(); e.stopPropagation();
          onCancel();
        }}
        onBlur={(e) => {
          if (!onCancel || changed) return;
          // Moving to this field's own buttons is not leaving it.
          if (e.relatedTarget && e.currentTarget.form && e.currentTarget.form.contains(e.relatedTarget)) return;
          onCancel();
        }} />
      {/* The hero's ask lights this key; it waits (the reason printed) until the name is her own. */}
      {lit
        ? <div className="actions-row" data-key-column><button className="cta" type="submit" {...whyOff('why-name', !next || (!!isPlain && isPlain(next)), NAME_PLAIN_WHY)}>{saveLabel}</button><WhyOff id="why-name" off={!next || (!!isPlain && isPlain(next))}>{NAME_PLAIN_WHY}</WhyOff></div>
        : <button className="mini" type="submit">{saveLabel}</button>}
      {mode === 'sheet' && <button type="button" className="evname-cancel" onClick={onCancel}>Cancel</button>}
    </form>
  );
}
