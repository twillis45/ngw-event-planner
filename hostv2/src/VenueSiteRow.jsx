// ─── "Paste the venue's website" — beside the venue field (owner 12/15/2026: "find nizuc.com for venue") ──
// One quiet raised key opens one input. The page is read on the host's tap, the facts are SHOWN with their source,
// and nothing is written until she taps Use these (the one lit key, only while facts are ready). Not this one puts
// everything away. Applying goes through venuePatchFromSite, the one venue writer, so the status, the location
// essential, the hero and the brief all read what the typed venue would have written.
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { looksLikeWebsite, readVenueSite, siteSummary, venuePatchFromSite } from '@app/lib/venueRead';
import { venueFor } from '@app/lib/venueFor';
import { phoneHref, isValidPhone } from '@app/lib/contactFormat';
import { focusKeepScroll } from './focusKeepScroll';

const TAP = { minHeight: 44 };

export default function VenueSiteRow({ event, draft, onApply, onFound }) {
  const [open, setOpen] = useState(false);
  const [link, setLink] = useState('');
  const [phase, setPhase] = useState('idle');   // idle | reading | found | said
  const [facts, setFacts] = useState(null);
  const [said, setSaid] = useState('');
  const [phone, setPhone] = useState('');
  const [addPhone, setAddPhone] = useState(false);
  const trigger = useRef(null);
  const useBtn = useRef(null);
  const latest = useRef(0);

  useEffect(() => { if (phase === 'found' && useBtn.current) focusKeepScroll(useBtn.current); }, [phase]);
  // The caller's own key steps back while this card's "Use these" is the one lit key on screen (owner 12/24/2026, one lit key).
  // A layout effect, so the caller's key steps back in the same paint the card appears (a passive one let both keys be lit for a frame).
  useLayoutEffect(() => { if (onFound) onFound(phase === 'found'); }, [phase, onFound]);

  const reset = () => { latest.current += 1; setOpen(false); setPhase('idle'); setFacts(null); setSaid(''); setPhone(''); setAddPhone(false); setLink(''); setTimeout(() => focusKeepScroll(trigger.current), 0); };
  const read = async (text) => {
    const id = ++latest.current;
    setPhase('reading'); setSaid('');
    const r = await readVenueSite(text);
    if (id !== latest.current) return;
    if (r.ok) { setFacts(r.facts); setPhase('found'); } else { setSaid(r.reason); setPhase('said'); }
  };
  const use = () => {
    const out = venuePatchFromSite(event, facts, { phone: isValidPhone(phone) ? phone : '', website: link.trim() });
    if (!out) { setSaid('We couldn’t read that page. Type the venue instead.'); setPhase('said'); return; }
    onApply(out.patch, out.msg);
    reset();
  };
  const card = facts ? siteSummary(facts) : null;
  const vf = venueFor(event);
  const hint = !open && looksLikeWebsite(draft);

  return (
    <div data-venue-site style={{ marginTop: 'var(--sp-2)' }}>
      {!open && (
        <button ref={trigger} type="button" className="mini" data-venue-site-open style={TAP}
          onClick={() => { setOpen(true); if (hint) setLink(String(draft).trim()); }}>
          {hint ? 'That looks like a website. Read it' : 'Paste the venue’s website'}
        </button>
      )}
      {open && (
        <div style={{ display: 'flex', gap: 'var(--sp-2)', alignItems: 'flex-end' }}>
          <label className="field-wrap" style={{ flex: 1, minWidth: 0 }}>
            <span className="field-label">The venue’s website</span>
            <input className="field ex-ph" data-venue-site-input inputMode="url" autoCapitalize="none" autoCorrect="off" spellCheck={false}
              style={{ maxWidth: 'none', width: '100%', ...TAP }} placeholder="For example: example-hall.com" value={link} autoFocus
              onChange={(e) => setLink(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && looksLikeWebsite(link)) read(link); if (e.key === 'Escape') reset(); }} />
          </label>
          <button type="button" className="mini" data-venue-site-read style={TAP} disabled={phase === 'reading' || !looksLikeWebsite(link)} onClick={() => read(link)}>Read it</button>
          <button type="button" className="mini" data-venue-site-close style={TAP} onClick={reset} aria-label="Close the website row">Close</button>
        </div>
      )}
      <p className="grounding" role="status" aria-live="polite" data-venue-site-status style={{ margin: 'var(--sp-1) 0 0', minHeight: phase === 'idle' ? 0 : undefined }}>
        {phase === 'reading' ? 'Reading the page…' : phase === 'said' ? said : ''}
      </p>
      {phase === 'found' && card && (
        <div role="group" aria-label={`What ${card.source} says`} data-venue-site-card style={{ marginTop: 'var(--sp-1)' }}>
          <p className="grounding" style={{ margin: 0 }}>Read from {card.source}. Nothing is saved until you tap Use these.</p>
          <p style={{ margin: '6px 0 0', fontWeight: 600 }} data-venue-site-name>{card.name || 'No name on that page'}</p>
          <p className="grounding" style={{ margin: '2px 0 0' }} data-venue-site-address>{card.address || 'No address on that page. Use the name, then search it to add the town.'}</p>
          <p className="grounding" style={{ margin: '2px 0 0' }} data-venue-site-phone>
            {card.phone
              ? <>{card.phone} <span>from {card.source}</span></>
              : addPhone
                ? <label>Venue phone <input className="field" type="tel" inputMode="tel" aria-label="Venue phone" value={phone} onChange={(e) => setPhone(e.target.value)} style={{ ...TAP, maxWidth: 220 }} /></label>
                : <button type="button" className="mini" data-venue-site-addphone style={TAP} onClick={() => setAddPhone(true)}>Add a phone</button>}
          </p>
          {card.email && <p className="grounding" style={{ margin: '2px 0 0' }} data-venue-site-email>{card.email} <span>from {card.source}</span></p>}
          <div style={{ display: 'flex', gap: 'var(--sp-2)', marginTop: 'var(--sp-2)' }}>
            <button ref={useBtn} type="button" className="cta" data-venue-site-use style={TAP} onClick={use}>Use these</button>
            <button type="button" className="mini" data-venue-site-no style={TAP} onClick={reset}>Not this one</button>
          </div>
        </div>
      )}
      {vf.phone && phase !== 'found' && (
        <p className="grounding" data-venue-phone style={{ margin: 'var(--sp-1) 0 0' }}>
          Venue phone: {phoneHref(vf.phone, 'tel') ? <a href={phoneHref(vf.phone, 'tel')} aria-label={`Call the venue at ${vf.phone}`}>{vf.phone}</a> : vf.phone}
          {vf.contactFrom ? ` · from ${vf.contactFrom}` : ''}
        </p>
      )}
    </div>
  );
}
