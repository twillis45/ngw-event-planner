// ─── GUESTS ON A WIDE SCREEN: THE GUESTS BESIDE UPDATES AND QUESTIONS (?neu=1; canvas BX-guests, GI13 beside GA1; owner 12/12/2026, changed 12/17/2026) ──────
// The left plate is the guests themselves: a compact header (the ring, the four readouts and the ONE lit key, which is the one that
// needs the host: nudge the ones who have not answered) over the whole list, which scrolls inside the plate. The right plate is Updates
// and questions: the kit's own page, so what is posted, answered or sent here is the same as on the phone, and nothing is opened over
// anything. A guest tapped in the list opens on the right (GA1).
// 12/17/2026, owner: "the guests themselves must be visible by default." The 12/12/2026 ruling put only the ring and four counts here and
// kept the list behind an "Open the room" key; on a wide screen the person came to Guests for the guests and found none, so the list is
// the plate and the ring is its header. "Open the room" and its Replies way back are gone with the state that held them.
// Nothing here owns a fact or a write: the counts, the pending names and the nudge are GuestsPage's (it hands them in through the kit
// host), the updates are UpdatesPage's. The ring is CSS only (a conic gradient on tokens), so no mark is drawn by hand.
// 12/18/2026, owner ("go with your recommendations", the 601-1023 build): the same two plates at EVERY tablet width, with or without the sidebar. The head is the ring as the
// Coming key and three 52px keys beside it (each count said once); the page's lit key is in the TOP BAR (UX_13 §2) and a plain Done replaces it while selecting; Your invite and
// Your answers are in the right plate under Updates; selecting turns the right plate into the selection panel; a keyboard line sits at its foot.
import UpdatesPage from '@app/guestsKit/UpdatesPage.jsx';
import { BxPair, BxPane } from './NeuBx.jsx';
import { sliceExtents } from '@app/lib/sliceFloor';
import { replyFilterApplies } from '@app/lib/guestReplyFilter';
import { ReplyKey, REPLY_TILES } from './NeuReplyKeys.jsx';
import { GuestPathRows, WhichReplied } from './NeuGuests.jsx';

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

function Readout({ n, stat, label, light }) {
  return (
    <div className="neu-gp-stat" data-stat={stat}>
      <span className="neu-gp-statn"><i className={'neu-light ' + light} aria-hidden="true" /><b>{n}</b></span>
      <span className="neu-gp-statl">{label}</span>
    </div>
  );
}

/** The head: the ring (the Coming key from 8 names) and the other replies as keys beside it. Each count is said once: the ring says Coming, the keys say the rest. */
function Summary({ counts, of, filterable, replyKey, setReplyKey, selecting }) {
  const named = counts.yes + counts.maybe + counts.pending + counts.no;
  const total = of || named;   // a plan with no planned number reads its named guests, never "of null"
  const core = (<>
    <span className="neu-gp-groove" aria-hidden="true" />
    <span className="neu-gp-arcs" aria-hidden="true" style={{ '--neu-ring': ringGradient(counts, total) }} />
    <span className="neu-gp-hole" aria-hidden="true" />
    <span className="neu-gp-core"><b>{counts.yes}</b><small>{'coming of ' + total}</small></span>
  </>);
  const said = counts.yes + ' coming of ' + total + ', ' + counts.pending + ' no reply, ' + counts.no + ' can’t make it';
  const keys = REPLY_TILES.filter(([k]) => k !== 'yes' && (k !== 'maybe' || counts.maybe > 0 || replyKey === 'maybe'));
  return (
    <div className={'neu-gp-head' + (selecting ? ' is-selecting' : '')} data-gp-head>
      {/* From 8 names the ring IS the Coming key (pressed in while it is the filter); under that it is a picture, as before. */}
      {filterable
        ? <button type="button" className="neu-gp-ring is-key" data-gp-ring data-stat="Coming" data-reply-key="yes" aria-pressed={replyKey === 'yes'}
          aria-label={'Coming, ' + counts.yes + ' of ' + total + (replyKey === 'yes' ? ', showing only these' : ', show only these')} onClick={() => setReplyKey(replyKey === 'yes' ? null : 'yes')}>{core}</button>
        : <div className="neu-gp-ring" role="img" data-gp-ring data-stat="Coming" aria-label={said}>{core}</div>}
      <div className="neu-gp-stats" data-gp-stats>
        {/* From 8 names the keys are the reply filter (NeuReplyKeys); under that they are readouts. */}
        {keys.map(([k, label, full, light, wide]) => (filterable
          ? <ReplyKey key={k} k={k} n={counts[k]} label={label} text={wide} full={full} light={light} on={replyKey === k} className="neu-gp-stat" onTap={() => setReplyKey(replyKey === k ? null : k)} />
          : <Readout key={k} n={counts[k]} stat={label} label={wide} light={light} />))}
      </div>
    </div>
  );
}

/** The keyboard line at the foot of the right plate (UX_13 §4): only keys that do something on this screen. Find is told of only when there is a Find box (8 names). */
function KeyLine({ hasFind }) {
  const keys = [[['↑', '↓'], 'next name'], hasFind ? [['/'], 'find'] : null, [['N'], 'add a name'], [['S'], 'select']].filter(Boolean);
  return (
    <p className="neu-gp-kbd" data-gp-keys aria-label="Keyboard shortcuts">
      {keys.map(([ks, w]) => <span key={w} className="neu-gp-kbdi">{ks.map((k) => <kbd key={k}>{k}</kbd>)} {w}</span>)}
    </p>
  );
}

export default function NeuGuestsPair({ p }) {
  const { ev, save, counts, of, named, replyKey, setReplyKey, toNudge, listEl, detailEl, onNudge, nudgeLabel, keyAction, chrome, status, sheetsEl, barEl, selecting, onDone,
    onInvite, inviteVal, openAnswers, answersLine, answersVal, hasFind, ask } = p;
  // THE PAGE'S ONE ACTION IS IN THE TOP BAR (UX_13 §2), where the iPad puts it; selecting, a plain Done takes its place. The same `.action` the kit's tablet bar uses, so it sits where it did.
  // A "which one replied?" question holds the right plate, and the page's action steps aside while it is up (owner 12/26/2026).
  const act = selecting || (ask && !detailEl) ? null : toNudge && nudgeLabel ? { label: nudgeLabel, go: onNudge, attr: 'data-gp-nudge' } : keyAction ? { label: keyAction.label, go: keyAction.go, attr: 'data-gp-key' } : null;
  return (<>
    <main className="view" data-view="guests">
      {chrome}
      {status}
      <div className="neu-gp" data-neu-guests-pair data-neu-panes>
      <BxPair>
        <BxPane label="Replies" data-gp-pane="replies">
          <Summary selecting={!!selecting} filterable={!!setReplyKey && replyFilterApplies(named)} replyKey={replyKey} setReplyKey={setReplyKey} counts={counts} of={of} />
          <div className="neu-gp-room" data-gp-list>{listEl}</div>
        </BxPane>
        <BxPane label={selecting ? 'Selected guests' : ask && !detailEl ? ask.q.heading : 'Updates and questions'} data-gp-pane="updates">
          {/* The plate's content scrolls in one box and the keyboard line is the foot beneath it, so the plate has two children with one gap (no auto margin to read as a hole). */}
          <div className="neu-gp-up">
            {selecting ? barEl : detailEl ? <div className="neu-gp-detail" data-gp-detail>{detailEl}</div> : ask ? <WhichReplied {...ask} /> : (
              <>
                <h2 className="neu-bx-ask">Updates and questions</h2>
                <div className="neu-gp-updates" data-gp-updates><UpdatesPage key={ev.id} ev={ev} save={save} nav={null} status={null} /></div>
                <GuestPathRows onInvite={onInvite} inviteVal={inviteVal} openAnswers={openAnswers} answersLine={answersLine} answersVal={answersVal} />
              </>
            )}
          </div>
          <KeyLine hasFind={hasFind} />
        </BxPane>
      </BxPair>
      </div>
      {sheetsEl}
    </main>
    {selecting
      ? <div className="action"><button type="button" className="neu-gp-done" data-select-done onClick={onDone}>Done</button></div>
      : act ? <div className="action"><button type="button" className="primary" {...{ [act.attr]: '' }} onClick={act.go}>{act.label}</button></div> : null}
  </>);
}
