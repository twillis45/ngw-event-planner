import { parseSmartEventText } from './smartParseEvent';
// ─── askPlan — deterministic Q&A over the host's OWN plan ─────────────────────
//
// NOT fake AI. This maps a free-text question to an answer COMPUTED from the same
// engine outputs the rest of the app already renders (money, food plan, guest
// count, forecast, readiness), and it ALWAYS names the assumptions behind the
// number ("basis"). No LLM, no invented facts: an unrecognized question is
// answered honestly ("I can't answer that from your plan") and pointed at the
// surface that can, rather than guessed at.
//
// answerPlanQuestion(question, ctx) → { answer, basis:[string], matched, route? }
//   ctx (all optional; a term is only used when its data is present):
//     money      { planned, committed, spent, expectedEstimated, unpricedItems, unpricedPlanned }  (lib/hostSpending)
//     foodPlan   { foodLow, foodHigh, perHeadLow, perHeadHigh, guests, perHeadGuests }  (playbookFoodPlan)
//     guests     number  (resolved head count)
//     guestBand  string  ("likely 56–81 on the day")
//     wx         { pop, risk, rainWindow, summary }  (weather)
//     readiness  { done, total, nextLabel }
//     eventName  string
//
// The caller passes a route the UI can deep-link to for each answer type.

import { unpricedText } from './shoppingSpent';
import { MONEY_LABELS, noPriceText, NOTHING_PRICED, moneyFigures, beforeMealText } from './moneyFigures';
const money$ = (n) => '$' + Math.round(Number(n) || 0).toLocaleString('en-US');
// How much of the plan's figure is still our guess, and apart from it how many ticked things have no price she paid
// (owner ruling 1, 12/16/2026; words 12/29/2026).
const moneyNotes = (money) => [
  Number(money.expectedEstimated) > 0 ? `About ${money$(money.expectedEstimated)} of that is ${MONEY_LABELS.estimated}.` : null,
  Number(money.unpricedItems) > 0 ? `${unpricedText(money.unpricedItems)}.` : null,
].filter(Boolean);

// Every number in the text, tagged with what the wording says it IS. A bare
// number is only money if nothing marks it as a head count — "50 people" and
// "for 50" are guests, not dollars.
const HEAD_NOUN = /^\s*(?:more\s+)?(?:people|guests?|heads?|persons?|folks|adults|kids|children|attendees)\b/i;

function scanNumbers(q) {
  const re = /(\$)?\s*(\d[\d,]*(?:\.\d+)?)\s*(k|thousand|grand)?/gi;
  const out = [];
  let m;
  while ((m = re.exec(q))) {
    const [full, dollar, digits, mult] = m;
    const n = parseFloat(digits.replace(/,/g, ''));
    if (!Number.isFinite(n)) continue;
    const after = q.slice(m.index + full.length);
    const before = q.slice(0, m.index);
    out.push({
      value: /k|thousand|grand/i.test(mult || '') ? n * 1000 : n,
      isMoney: !!dollar || !!mult || /^\s*(?:dollars?|bucks)\b/i.test(after),
      isHead: HEAD_NOUN.test(after) || /\bfor\s*$/i.test(before),
    });
  }
  return out;
}

// The dollar figure the host actually named — never a head count read as money.
function parseAmount(q) {
  const nums = scanNumbers(q);
  const money = nums.find((n) => n.isMoney) || nums.find((n) => !n.isHead);
  return money ? money.value : null;
}

// A head count named in the question ("for 50", "50 guests"), if any.
function parseHeadcount(q) {
  const head = scanNumbers(q).find((n) => n.isHead && !n.isMoney);
  // A party asked about in parts ("3 kids plus 20 guests") is read the way a typed sentence is, not first number first.
  return head ? parseSmartEventText(q).guests || head.value : null;
}

// Nouns that narrow a question to ONE part of the plan. The budget-fit answer
// speaks for the WHOLE plan's committed total, so it cannot answer these.
const SCOPED_TO_PART = /\b(crabs?|food|meat|seafood|shrimp|chicken|beef|sides?|drinks?|booze|alcohol|beer|wine|bar|cake|dessert|catering|caterer|vendors?|music|dj|band|photographer|photos?|video|rentals?|tent|decor|decorations?|flowers?|venue|space|ice|invitations?|favors?)\b/i;

// The honest "I can't answer that from your plan" reply — the one shape used
// both for a question we don't recognize and for one we recognize but cannot
// answer truthfully. The caller escalates on `matched: false`.
function unanswered(eventName) {
  return {
    answer: `I can answer questions about your money, food, guests, weather, and what's next — straight from ${eventName ? eventName + "'s" : 'your'} plan. Try “will $2,000 cover it?”, “how much food do I need?”, or “am I ready?”.`,
    basis: [],
    matched: false,
  };
}

// The list line a question names. Each line scores the words of its name that
// the question uses ("burger buns" is the buns line, not the patties); a tie goes
// to the line listed first. A first word too loose to name a line alone ("is it
// dry?" is not dry rub) never counts by itself.
const LOOSE = new Set(['and', 'for', 'the', 'with', 'dry', 'red', 'hot', 'sliced', 'shredded', 'disposable', 'plastic', 'baked', 'elbow', 'grown-folks', 'brown', 'bottled', 'serving', 'trash', 'to-go', 'zip', 'sugar', 'ingredients', 'section', 'drink', 'drinks', 'kit', 'bags']);
const wordIn = (q, w) => { const stem = w.replace(/(es|s)$/, ''); return stem.length >= 3 && new RegExp('\\b' + stem.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(e?s)?\\b', 'i').test(q); };
function matchListLine(q, list) {
  if (!Array.isArray(list) || !list.length) return null;
  let best = null; let bestScore = 0;
  for (const it of list) {
    if (!it || !it.item) continue;
    const words = String(it.item).replace(/\s*\(.*\)\s*/g, ' ').toLowerCase().split(/[^a-z-]+/).filter((w) => w.length >= 3);
    const hits = words.filter((w) => wordIn(q, w));
    if (!hits.some((w) => !LOOSE.has(w))) continue;
    if (hits.length > bestScore) { best = it; bestScore = hits.length; }
  }
  return best;
}

export function answerPlanQuestion(questionRaw, ctx = {}) {
  const q = String(questionRaw || '').toLowerCase().trim();
  if (!q) return null;
  const { money, foodPlan, guests, guestBand, guestNotice, wx, wxMissing, readiness, eventName } = ctx;
  const amount = parseAmount(q);
  const has = (re) => re.test(q);

  // ── Budget fit: "will $2000 cover it?", "is $5k enough?", "can I afford…"
  // Only answers the WHOLE plan at its CURRENT size. A question scoped to one
  // part ("cover the crabs") or to a different head count ("for 50") is a
  // different question — decline so the caller can escalate to a tool-calling
  // answer rather than quietly answering the one we can compute.
  // A NEGATIVE AMOUNT IS NOT A POSITIVE ONE (run 2, R2-19): "will $-5 cover
  // it?" was answered as $5. It is said back plainly instead.
  if (/(?:-\s*\$\s*\d|\$\s*-\s*\d)/.test(q) && money) {
    return { answer: 'A negative amount can’t cover a plan — try the amount you have, like “will $500 cover it?”.', basis: [], matched: true, route: 'budget' };
  }
  const askedHead = parseHeadcount(q);
  const partScoped = has(SCOPED_TO_PART);
  const whatIfSize = askedHead != null && (guests == null || askedHead !== Number(guests));
  const budgetShaped = amount != null && has(/\b(cover|enough|afford|budget|fit|too much|spend)\b/) && money;

  // A budget question we can't answer honestly is DECLINED outright, not left to
  // fall through — "is $2,000 enough for 50 guests?" would otherwise be caught by
  // the guests term below and answered with the head count, which is a different
  // wrong answer to the same money question.
  if (budgetShaped && (partScoped || whatIfSize)) return unanswered(eventName);

  if (budgetShaped) {
    // ONE FIGURE FOR "WHAT THE PLAN COSTS" (run 2, R2-18): this compared against
    // `committed` ($255) while Home and Money tell the host the plan's lines add
    // up to the EXPECTED total ($285) — so "will $270 cover it?" got yes here and
    // "more than $270" there. The expected total is the one the host is shown;
    // `committed` stays the fallback for a caller that has only that.
    const committed = Number(money.expected) > 0 ? Number(money.expected) : (Number(money.committed) || 0);
    const diff = amount - committed;
    // No "crab" (R2-17): this sentence was a crab feast's, on every event.
    // A $0 plan is not a figure to state (review 12/30/2026): the answer says nothing is priced.
    const basis = committed > 0 ? [`Your plan comes to about ${money$(committed)} so far — food, supplies, space, and anything you've priced, like vendors.`] : [];
    basis.push(...moneyNotes(money));
    const out = (money.leftOut || []).length;
    const answer = out && !(committed > 0)
      ? `I can’t say yet. ${NOTHING_PRICED}`
      : diff >= 0 && out
      ? `It covers the ${money$(committed)} priced so far. ${noPriceText(out)} yet, so I can’t say it covers everything.`
      : diff >= 0
      ? `${money$(amount)} covers what your plan comes to so far — you're about ${money$(diff)} under.`
      : `${money$(amount)} is about ${money$(-diff)} short of what your plan already comes to (${money$(committed)}).`;
    return { answer, basis, matched: true, route: 'budget' };
  }

  // ── Over / under budget, no amount: "how much am I over budget?", "am I over
  // budget?", "how far over?", "under budget?". Same figures as the fit answer
  // above (the expected total, else committed) against the budget the host set.
  // Missing either figure stays unmatched — never a guess. Scoped to one part
  // ("is the food over budget?") it is a different question, so it is declined.
  if (amount == null && money && has(/\b(over|under|within)\s+(?:my\s+|the\s+|our\s+)?budget\b|\bhow far (over|under)\b|\bover\s+by\s+how\s+much\b|\bam i\s+(over|under)\b/)) {
    const planned = Number(money.planned) || 0;
    const committed = Number(money.expected) > 0 ? Number(money.expected) : (Number(money.committed) || 0);
    if (partScoped || !(planned > 0) || !(committed > 0)) return unanswered(eventName);
    const diff = Math.round(planned) - Math.round(committed);
    const basis = [`Your budget is ${money$(planned)}; your plan comes to about ${money$(committed)} so far — food, supplies, space, and anything you've priced, like vendors.`];
    basis.push(...moneyNotes(money));
    const out = (money.leftOut || []).length;
    const holds = money.listOnly ? `${MONEY_LABELS.listsOnly} come` : 'What’s priced so far comes';
    const answer = diff < 0
      ? `You're about ${money$(-diff)} over your ${money$(planned)} budget.`
      : out
      ? `I can’t say yet. ${holds} to about ${money$(committed)} of your ${money$(planned)}. ${noPriceText(out)}.`
      : diff === 0
        ? `You're right at your ${money$(planned)} budget.`
        : `You're not over — about ${money$(diff)} under your ${money$(planned)} budget.`;
    return { answer, basis, matched: true, route: 'budget' };
  }

  // ── Spend so far: "how much have I spent?"
  if (has(/\bspent\b|how much.*(paid|out the door)|money.*(gone|spent)/) && money) {
    // Only a price she paid counts as spent (owner ruling 1, 12/16/2026).
    const spent = Number(money.spent) || 0;
    const un = Number(money.unpricedItems) || 0;
    const of = money.planned ? ` of your ${money$(money.planned)} budget` : '';
    const rest = un ? `${unpricedText(un)} (about ${money$(money.unpricedPlanned)}).` : '';
    const answer = spent > 0 ? `You’ve spent ${money$(spent)} so far${of}.${rest ? ' ' + rest : ''}`
      : rest ? `Not known yet. ${rest}` : `Nothing yet${of}.`;
    const basis = [un ? 'Only prices you enter count as spent. Add what you paid and this updates.'
      : spent > 0 ? 'Counts the prices you entered and what you’ve paid vendors.'
        : 'Tick what you buy and add what you paid.'];
    return { answer, basis, matched: true, route: 'budget' };
  }

  // ── Budget headroom: "how much can I still spend?", "what's left?"
  if (has(/\b(left|remaining|headroom|still (spend|have))\b/) && money && Number(money.planned) > 0) {
    // Measured against the expected cost (owner 11/22 basis; words 12/25/2026).
    const expected = Number(money.expected) > 0 ? Number(money.expected) : (Number(money.committed) || 0);
    const left = Math.round(Number(money.planned)) - Math.round(expected);
    const basis = [`Your budget is ${money$(money.planned)}; your plan comes to about ${money$(expected)} so far.`];
    basis.push(...moneyNotes(money));
    const unpriced = (money.leftOut || []).length;
    const answer = left >= 0 && unpriced
      ? `I can’t say yet. ${noPriceText(unpriced)}: ${money.leftOut.join(', ')}.`
      : left >= 0 && money.mealToPrice
      ? `${beforeMealText(moneyFigures(money))}.`
      : left >= 0
      ? `About ${money$(left)} left after what the plan is expected to cost.`
      : `Your plan is expected to cost ${money$(expected)}, ${money$(-left)} over your ${money$(money.planned)} budget.`;
    return { answer, basis, matched: true, route: 'budget' };
  }

  // ── One line of the list, named: "do I have enough chicken?", "how much ice?"
  // (owner screenshot 12/11 02:54). The plan can't see the host's fridge, so the
  // answer is what the plan calls for and whether that line is marked bought —
  // never a yes it can't know.
  const line = matchListLine(q, foodPlan && foodPlan.list);
  if (line && !budgetShaped) {
    const name = String(line.short || line.item).replace(/\s*\(.*\)\s*$/, '');
    const forN = foodPlan.guests || guests;
    if (line.skipped) return { answer: `${name} is off your list right now — you took it off.`, basis: ['From your shopping list.'], matched: true, route: 'food' };
    const u = String(line.unit || '').toLowerCase();
    const n = Number(line.qty) > 0 ? line.qty : null;
    const lower = name.toLowerCase();
    const amount = !n || /^(kit|supply|supplies)$/.test(u)
      ? `${name} is on your list`
      : /^(lbs?|oz|gal|gallons?|quarts?|qt)$/.test(u)
        ? `Your plan calls for ${n} ${u} of ${lower}`
        : `For ${lower}, your plan calls for ${n} ${u}`.trim();
    const bought = !!(foodPlan.got || {})[line.id];
    const answer = `${amount}${forN ? ` — sized for ${forN} guests` : ''}${line.basis ? `, ${line.basis}` : ''}. ${bought ? 'You’ve marked it bought.' : 'It isn’t marked bought yet.'}`;
    const basis = [`From the ${String(line.item)} line on your shopping list — the amount scales with the head count. I can’t see what you already have at home.`];
    return { answer, basis, matched: true, route: 'food', focus: line.id };
  }

  // ── Food amount / cost: "how much food?", "what's the food cost?", "per person?"
  if (has(/\bfood\b|\beat\b|\bmeal\b|per (person|head|guest)/) && foodPlan && (Number(foodPlan.foodLow) > 0 || Number(foodPlan.foodHigh) > 0)) {
    const range = foodPlan.foodLow === foodPlan.foodHigh ? money$(foodPlan.foodLow) : `${money$(foodPlan.foodLow)}–${money$(foodPlan.foodHigh)}`;
    const basis = [`Sized for ${foodPlan.guests || guests || 'your'} guests from your menu — quantities scale with the head count.`];
    let answer = `Your food plan runs about ${range}.`;
    if (has(/per (person|head|guest)/) && Number(foodPlan.perHeadLow) > 0) {
      const ph = foodPlan.perHeadLow === foodPlan.perHeadHigh ? money$(foodPlan.perHeadLow) : `${money$(foodPlan.perHeadLow)}–${money$(foodPlan.perHeadHigh)}`;
      // perHeadGuests: the count the per head was divided by (lib/perHead perHeadBasis).
      answer = `About ${ph} per person — ${range} in total for ${foodPlan.perHeadGuests || foodPlan.guests || guests} guests.`;
    }
    return { answer, basis, matched: true, route: 'food' };
  }

  // ── Guests: "how many are coming?", "how many going?"
  if (has(/how many\b|head ?count|\bguests?\b|\bcoming\b|\bgoing\b|\brsvp/) && (guests != null)) {
    // A typical count is said to be one (lib/guestCountFor guestCountNotice), never "you're planning around" (audit G5).
    if (guestNotice) return { answer: guestNotice, basis: ['Typical for this kind of event, not a number you gave.'], matched: true, route: 'guests' };
    const basis = [guestBand ? guestBand.replace(/^planned around\s*·?\s*/i, '') : `From your entered count / roster.`];
    return { answer: `You're planning around ${guests}${guestBand ? ` — ${guestBand.replace(/^planned around\s*·?\s*/i, '')}` : ''}.`, basis, matched: true, route: 'guests' };
  }

  // ── Weather / rain: "will it rain?", "what's the forecast?"
  // Two forecast shapes reach here: the outdoor risk (`pop`) and the day's plain
  // forecast (weather.js: `precipitation`, `temp`, `conditions`). Read either;
  // reading only `pop` sent "Will it rain?" to the broader look (owner, 12/11/2026).
  const WXQ = /\brain\b|\bweather\b|\bforecast\b|\bstorm\b|\btemperature\b|will it (rain|pour|snow)/;
  const wxPop = wx ? Number(wx.pop != null ? wx.pop : wx.precipitation) : NaN;
  if (has(WXQ) && wx && Number.isFinite(wxPop)) {
    const pop = Math.round(wxPop);
    const t = wx.temp && Number.isFinite(Number(wx.temp.min)) && Number.isFinite(Number(wx.temp.max))
      ? `${Math.round(wx.temp.min)}°–${Math.round(wx.temp.max)}°F` : '';
    const sky = String(wx.conditions || '').trim();
    const looks = [t, sky ? sky.charAt(0).toLowerCase() + sky.slice(1) : ''].filter(Boolean).join(', ');
    const rain = pop >= 40
      ? `Rain looks real — about ${pop}%${wx.rainWindow && wx.rainWindow.label ? `, most likely ${wx.rainWindow.label}` : ''}. Worth a backup plan.`
      : pop >= 20
        ? `A chance of rain — about ${pop}%. Keep an eye on it.`
        : `Rain looks unlikely — about ${pop}%.`;
    const answer = looks ? `${rain} ${looks.charAt(0).toUpperCase() + looks.slice(1)}.` : rain;
    const basis = [`From the forecast the app pulled for your day and place${wx._sample ? ' (a sample forecast — live weather turns on with the API key)' : ''}.`];
    return { answer, basis, matched: true, route: 'rain' };
  }

  // A weather question with no forecast to read is still answered from the plan: it says
  // plainly why, rather than handing off to the broader look.
  if (has(WXQ) && (wxMissing || wx)) {
    return { answer: 'No forecast to read for your day yet.', basis: [String(wxMissing || 'The forecast didn’t come through just now — ask again in a minute.')], matched: true, route: 'rain' };
  }

  // ── Readiness / what's next: "am I ready?", "what's left?", "what's next?"
  if (has(/\bready\b|what'?s (next|left)|am i (set|done|on track)|how (am i doing|far along)/) && readiness) {
    const { done, total, nextLabel } = readiness;
    const basis = [`Counts the planning essentials your plan tracks — set to ready only when the checklist agrees.`];
    const answer = (done >= total && total > 0)
      ? `You're set — all ${total} parts of your plan are handled.`
      : `${done} of ${total} parts of your plan handled${nextLabel ? `. Next up: ${String(nextLabel).replace(/[^.?!]$/, (c) => c + '.')}` : '.'}`;
    return { answer, basis, matched: true, route: 'plan' };
  }

  // ── Unrecognized — answer honestly, never guess.
  return unanswered(eventName);
}

export default answerPlanQuestion;
