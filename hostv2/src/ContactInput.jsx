// CONTACT INPUT — the one field for a phone, an email, or either (owner,
// 11/26/2026: "Make sure we are auto formatting contact info. Phone and email
// in both versions. Also add verification for those values."; 12/2/2026:
// "Format verification everywhere."). Rules from lib/contactFormat:
//   - She types freely; nothing reshapes the text under her cursor.
//   - When she leaves the field it is written in its saved form: a US phone
//     "(240) 555-0123", an email trimmed with its domain lowercased.
//   - If it isn't right, what she typed is kept and one plain line under the
//     field says what to fix. Nothing is blocked or dropped.
//   - A number saved before these rules shows formatted here; the stored text
//     changes only when she next edits the field.
import { useState } from 'react';
import {
  formatPhoneUS, phoneForStore, cleanEmail, contactForStore,
  phoneProblem, emailProblem, contactProblem,
} from '@app/lib/contactFormat';

const RULES = {
  phone: { store: phoneForStore, problem: phoneProblem, show: formatPhoneUS, type: 'tel', inputMode: 'tel', autoComplete: 'tel' },
  email: { store: cleanEmail, problem: emailProblem, show: (v) => v, type: 'email', inputMode: 'email', autoComplete: 'email' },
  contact: { store: contactForStore, problem: contactProblem, show: (v) => (String(v || '').includes('@') ? v : formatPhoneUS(v)), type: 'text', inputMode: 'email', autoComplete: 'off' },
};

export default function ContactInput({
  kind, label, value, onWrite, className, placeholder, id, style, ariaLabel, maxLength, autoComplete, problemClassName, problemSuffix, onKeyDown,
}) {
  const r = RULES[kind] || RULES.phone;
  const [left, setLeft] = useState(false);
  const [editing, setEditing] = useState(false);
  const v = value == null ? '' : String(value);
  const problem = left ? r.problem(v) : null;
  const pid = (id || 'ci-' + kind + '-' + String(label || '').replace(/\W+/g, '')) + '-problem';
  return (<>
    <input id={id} className={className} style={style} type={r.type} inputMode={r.inputMode}
      autoComplete={autoComplete || r.autoComplete} aria-label={ariaLabel || label} placeholder={placeholder} maxLength={maxLength}
      value={editing ? v : r.show(v)} data-contact-kind={kind}
      aria-invalid={problem ? true : undefined} aria-describedby={problem ? pid : undefined}
      onFocus={() => setEditing(true)} onKeyDown={onKeyDown}
      onChange={(e) => onWrite(e.target.value)}
      onBlur={() => {
        setEditing(false); setLeft(true);
        const saved = r.store(v);
        if (saved !== v) onWrite(saved);
      }} />
    {problem && <p className={problemClassName || 'warn-note contact-problem'} id={pid} role="status" data-contact-problem={kind}>{problem}{problemSuffix ? ' ' + problemSuffix : ''}</p>}
  </>);
}
