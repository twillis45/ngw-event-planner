// ─── GUESTS ON A WIDE SCREEN: REPLIES BESIDE UPDATES AND QUESTIONS (?neu=1; canvas BX-guests, GI13 beside GA1; owner 12/12/2026) ──────
// The left plate is the whole list in one ring: each arc is a reply, the gap is seats not filled, the four readouts say the same in
// numbers, and the ONE lit key is the one that needs the host (nudge the ones who have not answered). The right plate is Updates and
// questions: the kit's own page, so what is posted, answered or sent here is the same as on the phone, and nothing is opened over anything.
// "Open the room" shows every guest as a token in the left plate (the phone's GI7); a guest tapped there opens on the right (GA1).
// Nothing here owns a fact or a write: the counts, the pending names and the nudge are GuestsPage's (it hands them in through the kit
// host), the updates are UpdatesPage's. The ring is CSS only (a conic gradient on tokens), so no mark is drawn by hand.
import { useState } from 'react';
import UpdatesPage from '@app/guestsKit/UpdatesPage.jsx';
import { BxPair, BxPane } from './NeuBx.jsx';
import { Glyph } from './glyphs';
import { sliceExtents } from '@app/lib/sliceFloor';

const led = <i className="neu-led" aria-hidden="true" />;
const GAP = 2;   // degrees of empty ring between two arcs

// The arcs as one conic-gradient on the status tokens: coming (done), maybe (needs), no reply (now), can't (faint); the rest stays empty.
export function ringGradient(counts, of) {
  const segs = [
    [counts.yes, 'var(--neu-status-done)'], [counts.maybe, 'var(--neu-status-needs)'],
    [counts.pending, 'var(--neu-status-now)'], [counts.no, 'var(--neu-c-faint)'],
  ].filter(([n]) => n > 0);
  const total = Math.max(of || 0, segs.reduce((t, [n]) => t + n, 0), 1);
  const gap = segs.length > 1 ? GAP : 0;
  // THE SMALL SLICE RULE (lib/sliceFloor): one guest in two hundred is under the gap between arcs and was not drawn at all; every arc is at least 2% of the ring.
  const sweep = sliceExtents(segs.map(([n]) => n), total, 360);
  let at = 0;
  const stops = [];
  for (const [i, [, c]] of segs.entries()) {
    const end = at + sweep[i];
    stops.push(c + ' ' + at.toFixed(2) + 'deg ' + (end - gap).toFixed(2) + 'deg', 'transparent ' + (end - gap).toFixed(2) + 'deg ' + end.toFixed(2) + 'deg');
    at = end;
  }
  stops.push('transparent ' + at.toFixed(2) + 'deg 360deg');
  return 'conic-gradient(' + stops.join(', ') + ')';
}

function Readout({ n, label, light }) {
  return (
    <div className={'neu-gp-stat' + (light === 'is-now' ? ' is-needs-you' : '')} data-stat={label}>
      <span className="neu-gp-statn"><i className={'neu-light ' + light} aria-hidden="true" /><b>{n}</b></span>
      <span className="neu-gp-statl">{label}</span>
    </div>
  );
}

function Summary({ counts, of, onNudge, nudgeLabel, keyAction, pendingNames, openRoom }) {
  const open = Math.max(0, (of || 0) - (counts.yes + counts.maybe + counts.pending + counts.no));
  const names = pendingNames.length && pendingNames.length <= 3 ? pendingNames.join(pendingNames.length === 2 ? ' and ' : ', ') : '';
  return (
    <>
      <div className="neu-gp-ring" role="img" data-gp-ring
        aria-label={counts.yes + ' coming of ' + of + ', ' + counts.pending + ' no reply, ' + counts.no + ' can’t make it'}>
        <span className="neu-gp-groove" aria-hidden="true" />
        <span className="neu-gp-arcs" aria-hidden="true" style={{ '--neu-ring': ringGradient(counts, of) }} />
        <span className="neu-gp-hole" aria-hidden="true" />
        <span className="neu-gp-core"><b>{counts.yes}</b><small>{'coming of ' + of}</small></span>
      </div>
      <div className="neu-gp-stats" data-gp-stats>
        <Readout n={counts.yes} label="Coming" light="is-done" />
        {counts.maybe > 0 ? <Readout n={counts.maybe} label="Maybe" light="is-needs" /> : null}
        <Readout n={counts.pending} label="No reply" light="is-now" />
        <Readout n={counts.no} label="Can’t" light="is-open" />
        {open > 0 ? <Readout n={open} label="Open" light="is-open" /> : null}
      </div>
      {nudgeLabel ? <button type="button" className="neu-af-cta" data-gp-nudge onClick={onNudge}>{led}{nudgeLabel + (names ? ' · ' + names : '')}</button> : null}
      {!nudgeLabel && keyAction ? <button type="button" className="neu-af-cta" data-gp-key onClick={keyAction.go}>{led}{keyAction.label}</button> : null}
      <button type="button" className="neu-af-plain" data-gp-room onClick={openRoom}>Open the room<Glyph name="chevron" size={12} /></button>
      <p className="neu-af-fine">One ring, the whole list: each arc is a reply, the gap is seats not filled. The lit key is the one that needs you.</p>
    </>
  );
}

export default function NeuGuestsPair({ p }) {
  const { ev, save, counts, of, toNudge, listEl, detailEl, onNudge, nudgeLabel, keyAction, pendingNames, chrome, status, sheetsEl } = p;
  const [room, setRoom] = useState(false);
  return (
    <main className="view" data-view="guests">
      {chrome}
      {status}
      <div className="neu-gp" data-neu-guests-pair>
      <BxPair>
        <BxPane label="Replies" eyebrow="Guests & invite · replies" data-gp-pane="replies">
          {room ? (
            <>
              <button type="button" className="neu-af-plain neu-gp-back" data-gp-summary onClick={() => setRoom(false)}><Glyph name="chevron" back size={12} />Replies</button>
              <div className="neu-gp-room">{listEl}</div>
            </>
          ) : (
            <Summary counts={counts} of={of} onNudge={() => { setRoom(true); onNudge(); }} nudgeLabel={toNudge ? nudgeLabel : null} keyAction={keyAction} pendingNames={pendingNames} openRoom={() => setRoom(true)} />
          )}
        </BxPane>
        <BxPane label="Updates and questions" data-gp-pane="updates">
          {room && detailEl ? <div className="neu-gp-detail" data-gp-detail>{detailEl}</div> : (
            <>
              <h2 className="neu-bx-ask">Updates and questions</h2>
              <div className="neu-gp-updates" data-gp-updates><UpdatesPage key={ev.id} ev={ev} save={save} nav={null} status={null} /></div>
            </>
          )}
        </BxPane>
      </BxPair>
      </div>
      {sheetsEl}
    </main>
  );
}
