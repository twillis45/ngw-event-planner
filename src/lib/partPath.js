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
//                done  the step is done; a step that declares it is shown done
//                      only when it is, never by its place (a parked venue's
//                      steps are all still to come). Without it, the steps
//                      before the current one are done (Guests' rule).
//   order      the step keys in the order `now` is checked (default: the steps'
//              order). Guests checks the count before the replies.
//   action(s, current, ctx)  the bottom button for the current step, or null.
//
// The output keeps guestPath's shape: { steps, current, action }. Each step is
// { k, label, val, state } with state 'done' | 'now' | 'later'.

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

/** The path: every step with its state and value, the current step and its button. */
export function partPath(part, s, ctx) {
  const all = part.steps || [];
  const steps = all.filter((st) => !st.when || st.when(s));
  const keys = steps.map((st) => st.k);
  const byKey = Object.fromEntries(steps.map((st) => [st.k, st]));
  const order = (part.order || keys).filter((k) => byKey[k]);
  const isNow = (st) => (st.now ? !!st.now(s) : !(st.done && st.done(s)));
  const current = order.find((k) => isNow(byKey[k])) || null;
  const at = current ? keys.indexOf(current) : keys.length;
  const out = steps.map((st, i) => {
    const o = {
      k: st.k,
      label: typeof st.label === 'function' ? st.label(s) : st.label,
      val: st.value ? st.value(s) || '' : '',
      state: st.done ? (st.done(s) ? 'done' : i === at ? 'now' : 'later')
        : i < at ? 'done' : i === at ? 'now' : 'later',
    };
    if (st.sub) o.sub = st.sub(s) || '';
    return o;
  });
  const action = part.action ? part.action(s, current, ctx) || null : null;
  return { steps: out, current, action };
}
