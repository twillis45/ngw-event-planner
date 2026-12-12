// ─── THE MENU CALLS, TOGETHER (canvas W3, ?neu=1, phone) ─────────────────────────────────────────
// Once how the food happens is answered, the calls still open on the menu that we have a pick for (the
// drinks, a watch-party screen) sit on one plate: each with its answers, our pick lit, and our reason under it; one key
// takes every pick. Taking an answer or the key writes exactly what the choices sheet writes
// (settleChoicePatch); the sheet itself stays one tap away ("Open the full menu").
import { ChoiceQuestion } from '@app/guestsKit/PartPage.jsx';
import { engineChoice, shortPick } from '@app/lib/partPaths';
import { settleChoicePatch } from '@app/lib/choiceProvenance';

const WORDS = ['', 'One call', 'Two calls', 'Three calls'];

/** The open menu calls that have a pick to lead with (a call the engine proposes nothing for stays on the menu step); null unless two or three. */
export function menuCallsOf(event, ids, plan) {
  if (!Array.isArray(ids)) return null;
  const out = [];
  for (const id of ids) {
    const ch = engineChoice(event, id);
    const call = ((plan && plan.choices) || []).find((c) => c && c.id === id) || null;
    if (!ch || !ch.proposed || !ch.proposed.value || !(ch.options || []).length) continue;
    out.push({ id, call, label: (call && call.label) || id, options: ch.options, proposed: ch.proposed.value, why: ch.proposed.why });
  }
  return out.length >= 2 && out.length <= 3 ? out : null;
}

export const menuCallsKeyLabel = (n) => (n === 2 ? 'Go with both' : 'Go with all three');

/** One patch for every call's own pick, each built on the one before it so none overwrites another. */
export function settleAllPatch(event, calls) {
  let ev = event; let patch = {};
  for (const c of calls) { const p = settleChoicePatch(ev, c.id, c.proposed, 'host', c.call); patch = { ...patch, ...p }; ev = { ...ev, ...p }; }
  return patch;
}

export default function NeuMenuCalls({ event, calls, save, onOpen }) {
  const pickOne = (c, o) => save({ patch: settleChoicePatch(event, c.id, o, 'host', c.call), msg: 'Food: ' + shortPick(o) + '.' });
  return (
    <div data-menu-calls>
      <h2 className="gk-q">{WORDS[calls.length]}</h2>
      {calls.map((c) => (
        <ChoiceQuestion key={c.id} q={c.label}
          why={'Our pick is lit: ' + shortPick(c.proposed).replace(/^./, (x) => x.toLowerCase()) + '.' + (c.why ? ' ' + c.why : '')}
          options={c.options.map((o) => ({ label: shortPick(o), sub: shortPick(o) !== o ? o : '', on: o === c.proposed, pick: o === c.proposed, onPick: () => pickOne(c, o) }))} />
      ))}
      {onOpen ? <button type="button" className="link" data-menu-open onClick={onOpen}>Open the full menu</button> : null}
    </div>
  );
}
