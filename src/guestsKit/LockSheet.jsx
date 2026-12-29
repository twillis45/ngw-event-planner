// LOCK THE COUNT (owner, 11/25/2026: "the Guests page's bottom button
// after the reply-by date, and nowhere else"; owner 12/28/2026: ticking a count
// step opens it too, on any day, and it says what locking changes). hostv2's count lock, word for
// word, through lib/guestEdits: set it at the confirmed yeses (covers, not
// rows: a yes can bring a +1 or kids), or at the number planned around; once
// set, it can be reopened.
import { lockedHeadcount } from '@app/lib/guestCountFor';
import { guestPathState } from '@app/lib/guestPath';
import { showsReplyTracking } from '@app/lib/guestMode';
import { lockCountChoices, lockCountEdit, reopenCountEdit, LOCK_CHOICE_WORDS } from '@app/lib/guestEdits';
import Sheet from './Sheet.jsx';

export default function LockSheet({ ev, save, onDone }) {
  const locked = lockedHeadcount(ev);
  const pick = (ed) => { save(ed); onDone(); };
  return (
    <Sheet label="Lock the count" onDone={onDone}>
      <div className="grabber" aria-hidden="true" />
      <div className="sheethead"><h2>{locked ? 'Locked at ' + locked : 'Lock the count'}</h2><button className="link" onClick={onDone}>Done</button></div>
      {locked ? (<>
        <p className="qhelp">Food and seats size to {locked}. Reopen it if more replies come in.</p>
        <div className="grp"><button className="row gk-go" data-reopen onClick={() => pick(reopenCountEdit(ev))}>Reopen the count</button></div>
      </>) : (<>
        <p className="qhelp">{guestPathState(ev).replyByPassed ? 'Replies were due by now. ' : ''}Lock the number so food and seats size to it.</p>
        {showsReplyTracking(ev) && <p className="qhelp" data-lock-changes>Your names stay. Once the count is locked, the app stops reminding you to chase replies.</p>}
        <div className="grp" data-lock-options>
          {lockCountChoices(ev).map(({ id, n }) => <button key={id} className="row gk-go" data-lock={id} onClick={() => pick(lockCountEdit(n, id, ev))}><span className="nm">Set it at {n}<small>{LOCK_CHOICE_WORDS[id]}</small></span></button>)}
        </div>
        <p className="fine"><button className="link" onClick={onDone}>Check the list first</button></p>
      </>)}
    </Sheet>
  );
}
