// ─── THE SELECT BAR AND "SELECT ALL" (Guests list multi-select; owner 12/17/2026, slice 3) ───────────────────────────────
// While select mode is on, the list's rows carry a check (GuestRow's `pick`), "Select all N" is the list's first row, and this bar acts on
// what is checked: four reply keys, the lit nudge key, a plain Remove, and Done. The words and the one patch each action writes are
// lib/guestBulk's; nothing here counts a guest or writes the plan. The saved line with its Undo is drawn IN the bar while select mode is
// on (the kit's own line sits at the top of the page, off screen at 390 once the list is scrolled, and under the guest sheet).
// Everything is the depth look's (hostv2 neu-guest-select.css); GuestsPage only mounts these when the host hands in the depth look.
import { selectAllState } from '@app/lib/guestBulk';
import { nudgeLabel } from '@app/lib/guestTally';

const led = <i className="neu-led" aria-hidden="true" />;
// value, the words, the status light of the same reply on the reply keys (NeuReplyKeys), and rsvpState's name for it.
const KEYS = [['Yes', 'Coming', 'is-done', 'yes'], ['Maybe', 'Maybe', 'is-needs', 'maybe'], ['No', 'Can’t make it', 'is-open', 'no'], ['', 'No reply', 'is-now', 'pending']];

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
 * @param {object}   p.panel    the tablet's form (the pair's right plate): { names, marks }. `names` is who is selected, said once under the count; `marks` is each
 *                          selected guest's reply (rsvpState), so a key every one of them already has is pressed in (the one selected recipe). Without it, the bar.
 * @param {node}     p.saved    the shell's saved line with its Undo (GuestsKitV2 hands the page the element, not its parts), drawn here while selecting.
 *                          It is the kit's own line, so its words, its Undo and its timer stay the shell's; GuestsPage draws it nowhere else meanwhile.
 */
export default function GuestSelectBar({ count, nudge, line, saved, panel, onMark, onNudge, onRemove, onDone }) {
  const none = count === 0;
  const reach = (nudge && nudge.reach) || 0;
  const nudgeKey = (
    <button type="button" className="neu-af-cta neu-gs-nudge" data-select-nudge disabled={!reach} onClick={onNudge}>
      {reach ? led : null}{none ? 'Nudge the ones you can reach' : reach ? nudgeLabel(reach) : 'No one selected can be nudged'}
    </button>
  );
  const removeKey = <button type="button" className="neu-gs-remove" data-select-remove disabled={none} onClick={onRemove}>{none ? 'Remove' : 'Remove ' + count}</button>;
  // THE PANEL (owner 12/18/2026, the tablet pair): the right plate while selecting. Who is selected, the four keys as raised keys with their status light
  // (the bar's flat keys read as plain text on a plate), the lit nudge, Remove, and the line. Done is the top bar's, so it is not drawn here.
  if (panel) {
    const same = panel.marks && panel.marks.length && panel.marks.every((m) => m === panel.marks[0]) ? panel.marks[0] : null;
    return (
      <div className="neu-gs-bar is-panel" data-select-bar role="group" aria-label="Selected guests">
        {saved}
        <h2 className="neu-gs-title" data-select-count role="status" aria-live="polite">{none ? 'Tap names to select them' : count + ' selected'}</h2>
        {!none && panel.names ? <p className="neu-gs-who" data-select-names>{panel.names}</p> : null}
        <p className="neu-gs-lab" id="neu-gs-mark-lab">Mark them as</p>
        <div className="neu-gs-pkeys" role="group" aria-labelledby="neu-gs-mark-lab">
          {KEYS.map(([v, label, light, state]) => (
            <button key={label} type="button" className="neu-gp-stat neu-gs-pkey" data-mark={v || 'none'} aria-pressed={same === state} disabled={none} onClick={() => onMark(v)}>
              <i className={'neu-light ' + light} aria-hidden="true" /><span>{label}</span>
            </button>
          ))}
        </div>
        {nudgeKey}
        {removeKey}
        {!none && <p className="neu-g-fine neu-gs-note" data-select-note>{line}</p>}
      </div>
    );
  }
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
        {nudgeKey}
        {removeKey}
      </div>
      {!none && <p className="neu-g-fine neu-gs-note" data-select-note>{line}</p>}
    </div>
  );
}
