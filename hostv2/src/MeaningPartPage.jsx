// ─── WAVE 2 GROUP C3: MAKE IT YOURS AS A PART PAGE (?parts=new) ──────────────
// Spec §5 C3 (frozen 11/30/2026); owner approved the renders 12/2/2026
// ("Approved, keep protocol one tap down"). The headline is who it's for once
// she's said, and before that the page's own question in host speak: "What
// matters most about this one?" (owner, 12/2/2026, not "What are we really
// protecting?"). Three of the sheet's five fields are asked here, one at a
// time, in one card with Skip for now; the bottom button saves the one asked.
// Start to finish: who, why, the moment, the hashtag, each answer on its own
// line under its label (nothing squeezes it in the 1440 column).
//
// Everything else stays the old sheet's, one tap down: all five fields (their
// story and how the day should feel included), the military protocol, the
// invite page's message, the toast and the hashtag.
import { useState } from 'react';
import PartPage, { PartRows } from '@app/guestsKit/PartPage.jsx';
import { partPath } from '@app/lib/partPath';
import { tripWord } from '@app/lib/tripCopy';
import { heartFieldsFor, heartPlaceholders } from '@app/lib/heartPrompts';
import { neuIsOn } from './DoneCard.jsx';
import { NeuDateKick } from './NeuDatePage.jsx';

export const MEANING_TITLE = 'Make it yours';
export const MEANING_ASK = 'What matters most about this one?';
export const MEANING_SAVED = 'Saved. Your plan keeps this front and center.';

// The three asked here, in order; the sheet keeps all five.
export const MEANING_FIELDS = [
  { k: 'honoree', step: 'who', label: 'Who it’s for', ask: 'Who is it for?' },
  { k: 'meaning_why', step: 'why', label: 'Why it matters', ask: 'Why does this one matter?' },
  { k: 'must_have_moment', step: 'moment', label: 'The moment', ask: 'What’s the one moment that has to happen?' },
];
export const MEANING_TAG_ASK = 'What should guests tag?';
const clip = (s, n) => { const t = String(s || '').trim(); return t.length > n ? t.slice(0, n).trimEnd() + '…' : t; };
const tagOf = (ev) => (ev && ev.hashtag ? '#' + String(ev.hashtag).replace(/^#/, '') : '');

/** The path: who, why, the moment, the hashtag; an answer is the step's second line. */
export function meaningPart(h, event, asking) {
  return {
    key: 'meaning',
    questions: [],
    steps: [
      ...MEANING_FIELDS.map((f) => ({ k: f.step, label: f.label, value: () => '', sub: () => clip(h[f.k], 60), ask: () => f.ask, done: () => !!h[f.k] })),
      { k: 'tag', label: 'Hashtag', value: () => tagOf(event), ask: () => tripWord(event, 'tagAsk', MEANING_TAG_ASK), done: () => !!event.hashtag },
    ],
    action: () => (asking ? { kind: 'save', label: 'Save' } : null),
  };
}

export default function MeaningPartPage({ event, a, common, save }) {
  const h = heartFieldsFor(event) || {};
  const ph = heartPlaceholders(event.type) || {};
  const [skipped, setSkipped] = useState({});
  const [draft, setDraft] = useState('');
  const ask = MEANING_FIELDS.find((f) => !String(h[f.k] || '').trim() && !skipped[f.k]) || null;
  const path = partPath(meaningPart(h, event, !!ask), {});
  const doSave = () => {
    const v = draft.trim();
    if (!v || !ask) return;
    if (save({ patch: { [ask.k]: v }, msg: MEANING_SAVED })) setDraft('');
  };
  // One card: the question, its box and Skip for now (owner, 12/2/2026 renders).
  // The card is one item (data-item): Skip for now is last and alone in it, the
  // UX_11 rule 3 order, and the rows after the card are the page's, not its
  // (coordinator ruling, #417 flip triage, 12/3/2026).
  const questionEl = ask && (
    <div className="grp gk-card heart-ask" data-heart-ask={ask.k} data-item>
      <h3 className="gk-q sec"><label htmlFor={'mi-' + ask.k}>{ask.ask}</label></h3>
      <textarea id={'mi-' + ask.k} rows={2} value={draft} placeholder={ph[ask.k] || ''} onChange={(e) => setDraft(e.target.value)} />
      <button className="link" onClick={() => { setSkipped((s) => ({ ...s, [ask.k]: true })); setDraft(''); }}>Skip for now</button>
    </div>
  );
  const tag = tagOf(event);
  // THE DEPTH LOOK (?neu=1; canvas MK1-MK5): a light for each step under the Back link with how many are done, and
  // "N to answer" as the headline, counted from the same four steps (who, why, the moment, the hashtag).
  const neu = neuIsOn();
  const stepList = path.steps || [];
  const toAnswer = stepList.filter((x) => x.state !== 'done').length;
  const litK = (stepList.find((x) => x.state !== 'done') || {}).k;
  const kick = neu ? <NeuDateKick steps={stepList.map((x) => ({ ...x, state: x.state === 'done' ? 'done' : x.k === litK ? 'now' : 'open' }))} /> : null;
  const neuHero = neu && toAnswer > 0 ? { label: 'Make it yours · what matters most', figure: toAnswer + ' to answer' } : null;
  const after = (<>
    {questionEl}
    <PartRows data="extras" rows={[
      // Kept one tap down (owner, 12/2/2026): the ceremony order lives on the sheet.
      a.protocol ? { key: 'protocol', label: a.protocol, sub: 'The ceremony order and what needs lead time', go: a.meaningAll } : null,
      a.toastReady ? { key: 'toast', label: 'Draft the toast', sub: 'From what you wrote here', go: a.draftToast } : null,
      { key: 'tag', label: tag ? 'Your hashtag' : 'An event hashtag', val: tag, go: a.meaningAll },
    ]} />
  </>);
  return (
    <PartPage {...common} part="meaning" sub="" question={null}
      kicker={kick}
      hero={neuHero || { label: 'The heart of it', figure: h.honoree ? 'For ' + String(h.honoree).trim() : MEANING_ASK }}
      guide={ask ? 'Nothing here is required; skip any you like.' : 'Your words go into the schedule, the toast and the note we draft the day before.'}
      heading="Make it yours, start to finish" path={path}
      tap={{ who: a.meaningAll, why: a.meaningAll, moment: a.meaningAll, tag: a.meaningAll }}
      go={{ save: doSave }} plate plateExtra={after} moreTitle={MEANING_TITLE}
      more={[[{ key: 'all', label: 'All five on one page', go: a.meaningAll }]]} />
  );
}
