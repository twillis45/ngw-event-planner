// ─── CALLED OFF, ON HER SIDE (audit batch 4; words approved 1/1/2027) ────────
// The plan's top while it is off, and the two questions. The app's own buttons
// and field; nothing here writes (HostShellV2 does, through patchEvent).
import { useState } from 'react';
import { offHeadline } from '@app/lib/calledOff';
import { inviteHeard } from '@app/lib/invitesOut';

const stack = { display: 'flex', flexDirection: 'column', alignItems: 'stretch', gap: 'var(--sp-2)', marginTop: 'var(--sp-4)' };

export function CalledOffPlan({ event, onTellGuests, onCancelVendors, onBackOn }) {
  return (
    <section data-plan-off>
      <h2 className="mega" style={{ fontSize: 'var(--t-display-l)', lineHeight: 1.1 }}>{offHeadline(event)}</h2>
      <p className="mega-sub">Your plan is still here.</p>
      <div style={stack}>
        {onTellGuests && <button type="button" className="cta" onClick={onTellGuests}>Tell your guests</button>}
        {onCancelVendors && <button type="button" className="cta" onClick={onCancelVendors}>Cancel your vendors</button>}
        <button type="button" className="mini" onClick={onBackOn}>It’s back on</button>
      </div>
    </section>
  );
}

export function CallOffSheet({ onCallOff, onKeep }) {
  const [words, setWords] = useState('');
  return (
    <div data-call-off>
      <p className="v-meta">Nothing is deleted. Anyone who opens your links will see it’s off. Reminders stop, except for money you owe vendors or are due back.</p>
      <label className="field-wrap" style={{ display: 'block', marginTop: 'var(--sp-3)' }}>
        <span className="v-meta">Add a few words for guests (optional)</span>
        <textarea className="field" rows={2} maxLength={500} value={words} onChange={(e) => setWords(e.target.value)}
          style={{ width: '100%', maxWidth: 'none', resize: 'vertical', fontFamily: 'inherit', fontSize: 'var(--t-input)' }} />
      </label>
      <div style={stack}>
        <button type="button" className="cta" onClick={() => onCallOff(words)}>Call it off</button>
        <button type="button" className="mini" onClick={onKeep}>Keep it on</button>
      </div>
    </div>
  );
}

export function BackOnSheet({ event, onBackOn, onLeave }) {
  return (
    <div data-back-on>
      <p className="v-meta">Your links will show the plan again, and reminders restart.{inviteHeard(event) ? ' Anyone you told it was off needs to hear from you.' : ''}</p>
      <div style={stack}>
        <button type="button" className="cta" onClick={onBackOn}>Put it back on</button>
        <button type="button" className="mini" onClick={onLeave}>Leave it off</button>
      </div>
    </div>
  );
}
