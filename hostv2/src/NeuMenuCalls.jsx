// ─── THE MENU CALLS, TOGETHER (canvas W3, ?neu=1, phone) ─────────────────────────────────────────
// Once how the food happens is answered, the calls still open on the menu that we have a pick for (the
// drinks, a watch-party screen) sit on one plate: each with its answers, our pick lit, and our reason under it; one key
// takes every pick. Taking an answer or the key writes exactly what the choices sheet writes
// (settleChoicePatch); the sheet itself stays one tap away ("Open the full menu").
import { ChoiceQuestion } from '@app/guestsKit/PartPage.jsx';
import { engineChoice, shortPick } from '@app/lib/partPaths';
import { settleChoicePatch } from '@app/lib/choiceProvenance';

/** A pick as a short label: cut at the first comma or dash, and never leave a bracket open ("Add a section (brown liquor + mixers"). */
export const tidyPick = (pick) => {
  const t = shortPick(pick);
  const open = (t.match(/\(/g) || []).length; const close = (t.match(/\)/g) || []).length;
  return open > close ? t.slice(0, t.lastIndexOf('(')).trim() : t;
};

/** Every open call that has choices, whether or not we have a pick for it (a call we have none for is still there to answer); null unless two to four calls and at least one pick. */
export function menuCallsOf(event, ids, plan) {
  if (!Array.isArray(ids)) return null;
  const out = [];
  for (const id of ids) {
    const ch = engineChoice(event, id);
    const call = ((plan && plan.choices) || []).find((c) => c && c.id === id) || null;
    // a call the engine has no decision for still has its own answers on the plan
    const options = ch && (ch.options || []).length ? ch.options : ((call && call.options) || []).map((o) => (typeof o === 'string' ? o : o && o.value)).filter(Boolean);
    if (!options.length) continue;
    const proposed = ch && ch.proposed && ch.proposed.value ? ch.proposed.value : null;
    out.push({ id, call, label: (call && call.label) || id, options, proposed, why: proposed ? ch.proposed.why : '' });
  }
  return out.length >= 2 && out.length <= 4 && out.some((c) => c.proposed) ? out : null;
}

/** The calls the one key settles: those we have a pick for. */
export const pickedCalls = (calls) => calls.filter((c) => c.proposed);

/** The reason in one short sentence (the whole of it is on the choices sheet, one tap away). */
export const oneLine = (t) => {
  const s = String(t || '');
  const first = (s.match(/^[\s\S]*?[.!?](?=\s)/) || [s])[0]; // no lookbehind: Safari below 16.4
  if (first.length <= 100) return first;
  const cut = first.slice(0, 100).replace(/\s+\S*$/, '').replace(/[,;:\s]+$/, '');
  return cut + '…';
};
/** Short labels for one call's answers; where two would read the same ("Yes", "Yes"), those keep their whole text. */
const labelsOf = (options) => {
  const short = options.map(tidyPick);
  return options.map((o, i) => (short.filter((x) => x === short[i]).length > 1 ? o : short[i]));
};

const COUNT = ['', 'one', 'both', 'all three', 'all four'];
export const menuCallsKeyLabel = (calls) => {
  const k = pickedCalls(calls).length;
  return k === calls.length ? 'Go with ' + COUNT[k < 2 ? 1 : k] : 'Go with ' + (k === 1 ? 'our pick' : 'our ' + k + ' picks');
};
const WORDS = ['', 'One call', 'Two calls', 'Three calls', 'Four calls'];

/** One patch for every picked call, each built on the one before it so none overwrites another. */
export function settleAllPatch(event, calls) {
  let ev = event; let patch = {};
  for (const c of pickedCalls(calls)) { const p = settleChoicePatch(ev, c.id, c.proposed, 'host', c.call); patch = { ...patch, ...p }; ev = { ...ev, ...p }; }
  return patch;
}

export default function NeuMenuCalls({ event, calls, save, onOpen }) {
  const pickOne = (c, o) => save({ patch: settleChoicePatch(event, c.id, o, 'host', c.call), msg: 'Food: ' + tidyPick(o) + '.' });
  return (
    <div data-menu-calls>
      <h2 className="gk-q">{WORDS[calls.length]}</h2>
      {calls.map((c) => (
        <ChoiceQuestion key={c.id} q={c.label}
          why={c.proposed ? 'Our pick is lit: ' + tidyPick(c.proposed).replace(/^./, (x) => x.toLowerCase()) + '.' + (c.why ? ' ' + oneLine(c.why) : '') : 'We have no pick for this one. Choose what fits.'}
          options={labelsOf(c.options).map((label, i) => { const o = c.options[i]; return { label, sub: '', on: o === c.proposed, pick: o === c.proposed, onPick: () => pickOne(c, o) }; })} />
      ))}
      {onOpen ? <button type="button" className="link" data-menu-open onClick={onOpen}>Open the full menu</button> : null}
    </div>
  );
}
