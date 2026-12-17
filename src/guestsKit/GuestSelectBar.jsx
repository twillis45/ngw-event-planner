// ─── THE SELECT BAR AND "SELECT ALL" (Guests list multi-select; owner 12/17/2026, slice 3) ───────────────────────────────
// While select mode is on, the list's rows carry a check (GuestRow's `pick`), "Select all N" is the list's first row, and this bar acts on
// what is checked: four reply keys, the lit nudge key, a plain Remove, and Done. The words and the one patch each action writes are
// lib/guestBulk's; nothing here counts a guest or writes the plan. The saved line with its Undo is drawn IN the bar while select mode is
// on (the kit's own line sits at the top of the page, off screen at 390 once the list is scrolled, and under the guest sheet).
// Everything is the depth look's (hostv2 neu-guest-select.css); GuestsPage only mounts these when the host hands in the depth look.
import { selectAllState } from '@app/lib/guestBulk';
import { nudgeLabel } from '@app/lib/guestTally';

const led = <i className="neu-led" aria-hidden="true" />;
const KEYS = [['Yes', 'Coming'], ['Maybe', 'Maybe'], ['No', 'Can’t make it'], ['', 'No reply']];

/** The list's first row while selecting: check or clear everything that is shown (never what a filter or Find hides). */
export function SelectAllRow({ selected, shownIds, onToggle }) {
  const n = (shownIds || []).length;
  if (!n) return null;
  const st = selectAllState(selected, shownIds);
  return (
    <button type="button" role="checkbox" aria-checked={st === 'all' ? true : st === 'some' ? 'mixed' : false} className="row neu-gs-all" data-select-all onClick={onToggle}>
      <i className="chk" aria-hidden="true">{st === 'all' ? '✓' : st === 'some' ? '–' : ''}</i>
      <span className="nm"><span>Select all {n}</span></span>
    </button>
  );
}

/**
 * @param {number}   p.count    how many are selected (and shown)
 * @param {object}   p.nudge    lib/guestBulk bulkNudgeFor: { reach }
 * @param {string}   p.line     lib/guestBulk nudgeLine
 * @param {node}     p.saved    the shell's saved line with its Undo (GuestsKitV2 hands the page the element, not its parts), drawn here while selecting.
 *                          It is the kit's own line, so its words, its Undo and its timer stay the shell's; GuestsPage draws it nowhere else meanwhile.
 */
export default function GuestSelectBar({ count, nudge, line, saved, onMark, onNudge, onRemove, onDone }) {
  const none = count === 0;
  const reach = (nudge && nudge.reach) || 0;
  return (
    <div className="neu-gs-bar" data-select-bar role="group" aria-label="Selected guests">
      {saved}
      <div className="neu-gs-head">
        <b data-select-count role="status" aria-live="polite">{none ? 'Tap names to select them' : count + ' selected'}</b>
        <button type="button" className="neu-g-link" data-select-done onClick={onDone}>Done</button>
      </div>
      <div className="neu-gs-keys" role="group" aria-label="Mark the selected as">
        {KEYS.map(([v, label]) => <button key={label} type="button" className="neu-gs-key" data-mark={v || 'none'} disabled={none} onClick={() => onMark(v)}>{label}</button>)}
      </div>
      <div className="neu-gs-acts">
        <button type="button" className="neu-af-cta neu-gs-nudge" data-select-nudge disabled={!reach} onClick={onNudge}>
          {reach ? led : null}{none ? 'Nudge the ones you can reach' : reach ? nudgeLabel(reach) : 'No one selected can be nudged'}
        </button>
        <button type="button" className="neu-gs-remove" data-select-remove disabled={none} onClick={onRemove}>{none ? 'Remove' : 'Remove ' + count}</button>
      </div>
      {!none && <p className="neu-g-fine neu-gs-note" data-select-note>{line}</p>}
    </div>
  );
}
