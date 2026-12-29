// DietaryAnswer — the Dietary decision in two groups (owner, 12/12/2026).
//
// "Allergy separate from meal etc in food." A meal type (what a guest eats:
// Vegetarian, Vegan, Pescatarian) and an allergy or restriction (nuts,
// shellfish, gluten …) were one row of chips. They are two groups now, each
// with its own job:
//   - a meal type asks "How many?" and, once answered, the plan adds the
//     real, priced dish (the count is written to `dietCounts`, the one count
//     the plan sizes from; owner ruling 12/12/2026: never an invented count);
//   - an allergy names the lines on the list it affects, so they get checked.
// Ticking one never changes the other: the answer list keeps both
// (settleChoicePatch accumulates a multi answer) and the counts are separate keys.
import { useState } from 'react';
import { allergyKeyFor, allergyKeyPatch } from '@app/lib/playbooks';
import { MEALS } from '@app/lib/dietOptions';
import { dietaryCountsToAsk, itemDietaryFlags } from '@app/lib/playbooks';
import { dietCountsFor, allergyChoicesOf, dietChoicesOf, isAllergyChoice, guestNeedLists, noteBeyondChips } from '@app/lib/dietRows';
import { splitList } from '@app/lib/splitList';
import { answerList } from '@app/lib/decisionType';

/** The meal types a Dietary answer can name ("Standard" is no answer here). */
export const MEAL_TYPE_OPTIONS = Object.freeze(MEALS.filter((m) => m !== 'Standard'));

/** A Dietary decision's options, split: meal types, other diets, and (for an older combined list) allergies. */
export function splitDietaryOptions(options) {
  const all = Array.isArray(options) ? options : [];
  return {
    meal: all.filter((o) => MEAL_TYPE_OPTIONS.includes(o)),
    diet: all.filter((o) => !MEAL_TYPE_OPTIONS.includes(o) && !isAllergyChoice(o)),
    allergy: all.filter((o) => isAllergyChoice(o)),
  };
}

/** The menu calls with the allergy call moved to sit immediately before the diets call (allergies first). */
export function allergiesFirst(calls) {
  const list = Array.isArray(calls) ? [...calls] : [];
  const a = list.findIndex((d) => d && d.id === 'allergies');
  const d = list.findIndex((x) => x && x.id === 'dietary');
  if (a < 0 || d < 0 || a < d) return list;
  const [moved] = list.splice(a, 1);
  list.splice(d, 0, moved);
  return list;
}

/** The Allergies' own explicit answer: the one key that says nobody has one (owner, 12/22/2026). Settles the allergies and never the diets. */
export { NOBODY_ALLERGY_LABEL, ALL_ALLERGIES_LABEL } from '@app/lib/dietRows';

/**
 * THE ONE KEY THAT SETTLES THE ALLERGIES, on every surface (hero editor, food sheet, the Allergies call). Where no allergy is known it says
 * "Nobody has an allergy"; where one is known it says "Those are all of them" and never claims none (allergyKeyFor, lib/playbooks).
 * Renders nothing once the allergies are answered. `onDone` runs after the tap.
 */
export function AllergyKey({ event, patchEvent, className = 'mini', style, onDone }) {
  // The access needs the key opened, in the guests' own words. Opening writes nothing: "Noted" under the words records
  // them as seen, so a reply is never marked seen before it was on screen (engine review, 12/29).
  const [opened, setOpened] = useState(false);
  const key = allergyKeyFor(event);
  if (!key) return null;
  const record = () => { const w = allergyKeyPatch(event); if (!w) return false; patchEvent(w.patch, w.receipt); return true; };
  if (key.needs && opened) {
    return (
      <>
        <ul className="dm-allergies" data-access-needs>
          {key.needs.map((n) => <li key={n.name}><b>{n.name}</b>{' · '}{n.text}</li>)}
        </ul>
        <button type="button" className={className} style={style} data-access-noted
          onClick={() => { if (record()) setOpened(false); }}>Noted</button>
      </>
    );
  }
  return (
    <button type="button" className={className} style={style} data-allergies-access={key.needs ? true : undefined}
      data-allergies-nobody={key.needs || key.known ? undefined : true} data-allergies-all={!key.needs && key.known ? true : undefined}
      onClick={() => {
        if (key.needs) { setOpened(true); return; }
        if (record() && onDone) onDone();
      }}>{key.label}</button>
  );
}

/** Said under every allergy group: a tick is a flag to check, never an all-clear. */
export const ALLERGY_CHECK_LINE = 'Check the label on every dish and ask the guest. A tick here flags lines to check; it never makes one safe.';
export function AllergyCheckLine() {
  return <p className="grounding dm-allergy-note" data-allergy-check>{ALLERGY_CHECK_LINE}</p>;
}

/** "How many?" for each meal type ticked: one stepper each, written to dietCounts. */
export function MealTypeCounts({ event, onCount }) {
  const ticked = dietChoicesOf(event).filter((o) => MEAL_TYPE_OPTIONS.includes(o));
  if (!ticked.length) return null;
  const ask = new Set(dietaryCountsToAsk(event));
  const counts = dietCountsFor(event);
  return (
    <div className="dm-counts" data-dietary-counts>
      {ticked.map((k) => {
        const open = ask.has(k);
        const n = Number(counts[k]) || 0;
        const word = k.toLowerCase();
        return (
          <div key={k} className={'dm-count' + (open ? ' dm-ask' : '')} data-meal-count={k}>
            <span className="dm-q">{open ? 'How many ' + word + ' guests?' : k + ' guests'}</span>
            <span className="dm-step">
              <button type="button" className="mini dm-key" aria-label={'Fewer ' + word + ' guests'}
                disabled={open || n <= 0} onClick={() => onCount(k, n - 1)}>−</button>
              <output className="dm-n" aria-live="polite">{open ? '—' : n}</output>
              <button type="button" className="mini dm-key" aria-label={'More ' + word + ' guests'}
                onClick={() => onCount(k, open ? 1 : n + 1)}>+</button>
            </span>
          </div>
        );
      })}
    </div>
  );
}

/** Each allergy (those ticked on the answer, or `tags`), with the lines on the list it flags. */
export function AllergyLines({ event, list, tags }) {
  const ticked = (tags || allergyChoicesOf(event));
  return <FlagLines ticked={ticked} list={list} className="dm-allergies" dataKey="data-dietary-allergies" itemKey="data-allergy" />;
}

/** Each diet ticked (not a meal type, not an allergy), with the lines it flags. */
export function DietLines({ event, list, tags }) {
  const ticked = (tags || dietChoicesOf(event)).filter((o) => !MEAL_TYPE_OPTIONS.includes(o));
  return <FlagLines ticked={ticked} list={list} className="dm-diets" dataKey="data-dietary-diets" itemKey="data-diet" />;
}

function FlagLines({ ticked, list, className, dataKey, itemKey }) {
  if (!ticked.length) return null;
  const live = (Array.isArray(list) ? list : []).filter((it) => it && !it.skipped);
  return (
    <ul className={className} {...{ [dataKey]: true }}>
      {ticked.map((k) => {
        const lines = live.filter((it) => itemDietaryFlags((it.dietDerived && it.short) || it.item || it.short, [k]).length)
          .map((it) => it.short || it.item);
        return (
          <li key={k} {...{ [itemKey]: k }}>
            <b>{k}</b>{' · '}{lines.length ? 'check ' + lines.join(', ') : 'no line matched by name, so check every label'}
          </li>
        );
      })}
    </ul>
  );
}

/** A guest's allergies, then diets, as a compact row line: every allergy is always named (never folded into "+N more"). */
export function guestNeedsLine(g, mealShort) {
  const l = guestNeedLists(g);
  const note = noteBeyondChips(l);
  const rest = [
    l.meal ? ((mealShort && mealShort[l.meal]) || l.meal) : null,
    l.diets.length ? 'Diets: ' + l.diets.join(', ') : null,
    note,
  ].filter(Boolean);
  const allergy = l.allergies.length ? 'Allergies: ' + l.allergies.join(', ') : null;
  const shown = rest.slice(0, allergy ? 1 : 2);
  const more = rest.length - shown.length;
  return { allergy, shown, more };
}

/** The guest's allergies and diets as TWO labeled lists, allergies first and marked; then the note, under its own label. */
export function GuestNeedLists({ g }) {
  const l = guestNeedLists(g);
  const note = noteBeyondChips(l);
  if (!l.allergies.length && !l.diets.length && !note) return null;
  return (
    <>
      {l.allergies.length > 0 && (
        <span className="gm-allergy" data-guest-allergies>
          <b className="gm-list-label">Allergies</b>
          {l.allergies.map((x) => <span key={x} className="tag plan">{x}</span>)}
        </span>
      )}
      {l.diets.length > 0 && (
        <span className="gm-dietlist" data-guest-diets>
          <b className="gm-list-label">Diets</b>
          {l.diets.map((x) => <span key={x} className="tag plan">{x}</span>)}
        </span>
      )}
      {note && (
        <span className="gm-dietlist" data-guest-words>
          <b className="gm-list-label">In their words</b>
          <span className="tag plan">{note}</span>
        </span>
      )}
    </>
  );
}

/** Several entries in one box, written on blur or Enter as a list (commas, semicolons or "and" separate them). */
export function ListField({ values, onCommit, placeholder, label }) {
  const shown = (Array.isArray(values) ? values : []).join(', ');
  const commit = (raw) => {
    const next = splitList(raw, /[;,\n]|\band\b/i)
      .filter((x, i, a) => a.findIndex((y) => y.toLowerCase() === x.toLowerCase()) === i);
    if (next.join('|') !== (Array.isArray(values) ? values : []).join('|')) onCommit(next);
  };
  return (
    <input className="field ged-field" placeholder={placeholder} aria-label={label} key={shown} defaultValue={shown}
      onBlur={(e) => commit(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); commit(e.target.value); } }} />
  );
}
