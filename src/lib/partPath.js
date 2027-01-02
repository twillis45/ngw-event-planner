// ONE PATH ENGINE FOR EVERY PLAN PART (owner, 11/29/2026: "Use your
// recommendations to finish the development"; UX_12 direction E, "a page for
// each plan part"). Guests had the first one (lib/guestPath): its questions one
// at a time, then "start to finish" with each step's state and value, and one
// bottom button that always says the next thing. This is that engine, so Food,
// drinks & supplies, Venue and Your money read the same way, and the lit step
// and the button still come from one source.
//
// A part declares, in plain data and small rules:
//   questions  [{ k, ask(ev) }]   what to ask, in order; an answer is a saved field,
//                                 so a question is asked while ask(ev) is true.
//   steps      [{ k, label, value(s), sub?(s), when?(s), now?(s), done?(s) }]
//                sub   a second line under the label (only when declared);
//                when  the step applies to this plan (default: always);
//                now   the step is the one to do (default: not done);
//                ask   the step's own question, said as its second line while the step is
//                      not done and has no sub of its own (emptyLine, below). A step with no
//                      ask says nothing: no page writes its own "Not yet" (owner, 12/16/2026);
//                done  the step is done; a step that declares it is shown done
//                      only when it is, never by its place (a parked venue's
//                      steps are all still to come). Without it, the steps
//                      before the current one are done (Guests' rule).
//   order      the step keys in the order `now` is checked (default: the steps'
//              order). Guests checks the count before the replies.
//   action(s, current, ctx)  the bottom button for the current step, or null.
//
// THE ENGINE LEADS (owner, 11/29/2026: "don't lose the application or engine
// recommended"). `ctx.engine` = { step, label }: the engine's next action for
// this part (the board's own queue, never a second ranker). When it names a
// step the plan has, that step is the one lit and the button is the engine's.
//
// The output keeps guestPath's shape: { steps, current, action }. Each step is
// { k, label, val, state } with state 'done' | 'now' | 'later'.

// THE LIT KEY NAMES THE NEXT WORK, NOT THE CONTAINER (owner 12/16/2026: a Food page lit "Open the food plan" while the
// real next work was "Make the 3 menu calls"). A label that opens a place says where the host is going; the work is the
// verb and the thing to decide or make. One test, read by the path below and by every ratchet and spec:
// "Open X", "Continue", "Next", "Go", "View" and "Start" are containers. "Go with <the pick>" is the act (lib/partPaths goWithLabel).
import { firstSentence } from './askVoice';

const CONTAINER_LABEL = /^(?:open|continue|next|go(?!\s+with\b)|view|start)(?=\s|$)/i;
/** True for a key label that names the place it opens instead of the work. */
export const isContainerLabel = (label) => CONTAINER_LABEL.test(String(label || '').trim());

/**
 * "Answer the 3 guest questions": the one writer of this sentence (audit 12/17/2026).
 * `one` is the singular's own words when they are not "<noun> question".
 */
export const answerLabel = (n, noun, one) => (n === 1 ? 'Answer the ' + (one || noun + ' question') : 'Answer the ' + n + ' ' + noun + ' questions');

// THE LONGEST SENTENCE A KEY HOLDS (12/30/2026: the Cancun flights key printed a whole refund rule).
export const WORK_KEY_MAX = 60;

/**
 * THE WORDS OF THE WORK, from a step's or cue's own sentence ("Add the location.", "Send the invite — then pick a card"): the first clause of
 * the first sentence, no closing period. One reader for every key that has no part act to borrow (a cue, an urgent step), so no screen
 * hand-writes a label. Null for an empty sentence, one that only names a place, or one past WORK_KEY_MAX, never a cut sentence (then the
 * caller keeps the label it had). A cue's label is authored as a key, not a step's prose: its reader passes `max` Infinity (lib/phaseProgress).
 */
export const workWords = (text, max = WORK_KEY_MAX) => {
  const t = firstSentence(String(text || '').split(/\s+[—–]\s+|:\s+/)[0]).replace(/[\s.!?]+$/, '').trim();
  return t && t.length <= max && !isContainerLabel(t) ? t : null;
};

// A STEP IS SAID ONCE (owner 1/2/2027): the headline says the step, its key says only the act. The one reader of a step's words for a key: the
// step's own words, whole when they fit STEP_KEY_MAX, else up to its first "about", "for" or "with". Never an ellipsis, never new words; null when
// no such cut reads as an act (the caller keeps its "Open …" label).
export const STEP_KEY_MAX = 32;
const STEP_DETAIL = /\s+(?:about|for|with)\b/;   // lowercase only: "Cancel For Any Reason" is a name
const NOT_A_CUT = /^(?:if|when|before|after|unless|once|while|until|do not|don['’]t|never|skip|no)\b/i;   // a cut here would change the meaning
export const stepKey = (words) => {
  const t = workWords(words, Infinity);
  if (!t || t.length <= STEP_KEY_MAX) return t;
  const m = !NOT_A_CUT.test(t) && STEP_DETAIL.exec(t);
  if (!m) return null;
  const p = t.slice(0, m.index).replace(/[\s,;]+$/, '');
  // one word ("Ask"), a dangling word ("Find the one") or an open bracket or quote is no act
  const reads = p.split(/\s+/).length >= 2 && !/\b(?:the|a|an|ones?|what|only|any|and|or)$/i.test(p) && (p.match(/[(]/g) || []).length === (p.match(/[)]/g) || []).length && (p.match(/["“”]/g) || []).length % 2 === 0;
  return reads && p.length <= STEP_KEY_MAX ? p : null;
};
/** A list row under a headline: when the headline already says the row's title (whole, or cut with … past its cap), the row takes the step's key. */
export const titleUnderHeadline = (title, headline) => {
  const bare = (x) => String(x || '').replace(/[.?!]+$/, '').trim().toLowerCase();
  const h = bare(headline);
  const said = title && (bare(title) === h || (h.endsWith('…') && bare(title).startsWith(h.slice(0, -1))));
  return said ? stepKey(title) || title : title;
};

/** The questions still to ask, in the part's order. */
export function partQuestions(part, ev) {
  const out = [];
  for (const q of part.questions || []) {
    let ask = false;
    try { ask = !!q.ask(ev); } catch { ask = false; }
    if (ask) out.push(q.k);
  }
  return out;
}

/** THE ONE EMPTY-STATE LINE (owner, 12/16/2026: "Not yet" says nothing). An unanswered step says the
 *  question it asks, from its own `ask`; a step with no ask says nothing, never a placeholder word. */
export function emptyLine(st, s) {
  if (!st || !st.ask) return '';
  const q = typeof st.ask === 'function' ? st.ask(s) : st.ask;
  return String(q || '').trim();
}

/** THE ONE ROW LINE: a step reads "value · question". A step with no value (nothing, or only the placeholder dash) reads as its question alone:
 *  no leading dash, no leading dot (owner 12/17/2026). Every renderer joins through this. */
export function stepReading(st) {
  const val = String((st && st.val) || '').trim();
  return [/^[—–-]$/.test(val) ? '' : val, st && st.sub].filter(Boolean).join(' · ');
}

/** The path: every step with its state and value, the current step and its button. */
export function partPath(part, s, ctx) {
  const all = part.steps || [];
  const steps = all.filter((st) => !st.when || st.when(s));
  const keys = steps.map((st) => st.k);
  const byKey = Object.fromEntries(steps.map((st) => [st.k, st]));
  const order = (part.order || keys).filter((k) => byKey[k]);
  const isNow = (st) => (st.now ? !!st.now(s) : !(st.done && st.done(s)));
  // A STEP THAT IS DONE STAYS DONE (owner's phone 12/11/2026 6:09, Food: "Start to finish 4 of 5
  // done" over "Bought · 10 of 10 bought", with "Buy beer · 2 days late" under it). A board action
  // pointing at a step can light it only while that step is still open by its own count; once its
  // own done() holds, the action is stale and the path keeps its own order and its own button.
  // Every part reads this one function, so the rule holds for all of them.
  const engStep = ctx && typeof ctx === 'object' && ctx.engine ? byKey[ctx.engine.step] : null;
  const engine = engStep && !(engStep.done && engStep.done(s)) ? ctx.engine : null;
  const current = engine ? engine.step : order.find((k) => isNow(byKey[k])) || null;
  const at = current ? keys.indexOf(current) : keys.length;
  const out = steps.map((st, i) => {
    const o = {
      k: st.k,
      label: typeof st.label === 'function' ? st.label(s) : st.label,
      val: st.value ? st.value(s) || '' : '',
      state: engine && st.k === current ? 'now'
        : st.done ? (st.done(s) ? 'done' : i === at ? 'now' : 'later')
        : i < at ? 'done' : i === at ? 'now' : 'later',
    };
    if (st.sub) o.sub = st.sub(s) || '';
    if (!o.sub && o.state !== 'done') { const q = emptyLine(st, s); if (q) o.sub = q; }
    // A step may say it is LATE (past its own dates, still open): a flag beside its state,
    // so 'now' / 'done' / 'later' keep their meaning and every reader of state is unchanged.
    if (st.late && o.state !== 'done' && st.late(s)) o.late = true;
    return o;
  });
  // THE LIT KEY NAMES THE NEXT WORK (owner 12/16/2026): the engine picks the step; when its label only names the place it opens
  // ("Open the food plan"), the key is the part's own act for that step ("Make the 3 menu calls"), read from the same step
  // data the row lists (an engine lead with no words, as the shell's own status paths carry, reads the same). One helper for every part. A step the part has no act for keeps the engine's words.
  const own = engine && (!engine.label || isContainerLabel(engine.label)) && part.action ? part.action(s, engine.step, ctx) || null : null;
  const action = own && own.label && !isContainerLabel(own.label) ? own
    : engine ? { step: engine.step, kind: 'engine', label: engine.label }
    : part.action ? part.action(s, current, ctx) || null : null;
  return { steps: out, current, action };
}
