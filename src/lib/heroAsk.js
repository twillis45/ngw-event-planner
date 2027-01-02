// ─── THE HERO ASK VOCABULARY — one home, so one derivation ────────────────────
//
// Extracted from HostShellV2 (board ruling C, 2026-07-30). These were module-private
// to the shell, which meant the ONE invariant that matters here — the card title never
// re-speaks the ask that is already on screen — could not be asserted anywhere except
// by eye. It shipped broken twice. They live here now so heroAskDedup.test.js can prove
// the dedup predicate over real seeded events instead of a hand-copied mirror of it.
//
// PURE display mappers: no React, no component state, no event mutation.
import { normalizeAsk, firstSentence } from './askVoice';
import { stepOfAction, actionIsLate } from './actionReason';

// REBALANCE 2026-07-17 — the ASK vocabulary. The display slot speaks the next
// action in plain hand-holder words (2–4 words, ≤2 lines at display size); the
// panel beneath carries the specifics. Raw queue titles are card copy and can
// be proper nouns ("Confirm Semper Catering Co") — never display material.
const HERO_NOUN = { cater: 'caterer', dj: 'DJ', music: 'DJ', photo: 'photographer', video: 'videographer', flor: 'florist', flower: 'florist', venue: 'venue', rental: 'rentals', bar: 'bartender', cake: 'baker', transport: 'driver' };

// ─── THE ASK KINDS — the one copy table (six root causes, cause 1, part 2) ───
//
// The hero's headline used to be chosen by words in the item's title: a ladder
// of regexes over "budget", "venue", "guest", "serving", "conflict", "count",
// "Confirm …", "Send payment to …". Every misfire this file's history records
// was that mechanism: "3 guests still need a room" asked "Add who's coming.",
// "Sort where everyone stays" asked "Add the location.", "… arrives before venue
// access" asked "Add the location.", a step that said "serving" asked "Decide
// the menu.".
//
// Now the producer, which knows what its item is, DECLARES it: `ask` (its own
// sentence) or `askKind` (one of the kinds below). A vendor kind names the
// vendor it is about by `vendorId` (or its route's), and the noun comes from
// that vendor's category, never from the title. heroAskFor reads the
// declaration and nothing else; a title is only ever spoken back as itself.
// Pinned by heroAskReadsTheDeclaration.test.js over all 47 playbooks.
export const ASK_KINDS = Object.freeze({
  budget: 'How much do you want to spend?',
  'budget-over': 'Bring the plan inside your budget.',
  guests: 'Add who’s coming.',
  rsvp: 'Nudge your RSVPs.',
  'start-time': 'Confirm the start time.',
  date: 'Pick the day.',
  // The invite waits on these (inviteGaps; owner 12/24/2026): PROPOSED wording, Opus-reviewed spec, owner sees renders.
  name: 'Name your event.',
  'street-address': 'Add the street address.',
  location: 'Add the location.',
  // At home the place is set (her home); what is missing is where it is. The
  // one sentence for it: the venue gate, the checklist row and the card's own
  // decision line all speak this (live 11/23/2026). ONE ADDRESS ASK (owner,
  // render 11, 11/24/2026): it asks for the address, and a city or a ZIP
  // answers it too. Was "Add your city.".
  town: 'Add your address.',
  // THE KIND OF PLACE IS ASKED BEFORE THE PLACE (owner 12/20/2026): nothing said about it, not even its kind. The hero shows the Venue
  // page's own keys (venueFor VENUE_KINDS) under this question.
  'venue-kind': 'Where is it?',
  'venue-kind-trip': 'Where are you staying?',
  conflict: 'Untangle your vendors.',
  decisions: 'Settle your decisions.',
  'catering-count': 'Fix the catering count.',
  'food-provider': 'Decide who provides the food.',
  'food-service': 'Choose how the food is served.',
  'food-dietary': 'Note the dietary needs.',
  'food-allergy': 'Note the food allergies.',
  menu: 'Decide the menu.',
  'get-food': 'Get the food.',
  // A buy that is not food (a bug-spray kit, plates, ice-chest supplies) is
  // not "the food" (owner screenshot 12/9/2026). The list's own groups decide.
  'get-supplies': 'Get the supplies.',
  // DRINKS ARE NOT "THE FOOD" (owner's phone 12/11/2026 5:46, "Get the food." over the beer note:
  // "where is this taking me and what do you want me to do?"). A drinks-only buy says drinks.
  'get-drinks': 'Get the drinks.',
  'get-food-drinks': 'Get the food and drinks.',
  'do-shopping': 'Do the shopping.',
  'catch-up': 'Catch up on this step.',
  // A step whose window closed before the plan was made: due now, not behind, so no "catch up".
  'due-now': 'Do this step now.',
});
// "Catch up" blames; it is said only when the one verdict (taskIsOverdue, through actionIsLate) calls the step late. A step past its
// window that the plan was made too late to reach is due now.
const catchUpFor = (a, event) => {
  const past = Number.isFinite(Number(a && a.dueInDays)) && Number(a.dueInDays) < 0;
  return past && stepOfAction(a, event) && !actionIsLate(a, event) ? ASK_KINDS['due-now'] : ASK_KINDS['catch-up'];
};
// IS THIS THE VENUE ASK? (cohesion F, 11/24/2026). By what the item DECLARES:
// the venue blocker's type, or the location kind its producer stamps (the
// ledger's location and venue-address cues). Never by its words — "Then, in
// order" used a regex over the title here, and a title is copy.
export function asksForTheVenue(a) {
  return !!a && (a.blockerType === 'venue-selection' || a.askKind === 'location');
}
// IS THIS THE START-TIME ASK? By what the item declares (the ladder's date rung and the readiness cue stamp it): the day is already set, so the
// hero asks only the hour (owner 12/24/2026, "Next step can be an input").
export const asksForTheStartTime = (a) => !!a && a.askKind === 'start-time';
// A vendor kind's verb. The noun is the declared vendor's category.
export const VENDOR_ASK_VERBS = Object.freeze({
  'vendor-confirm': 'Confirm', 'vendor-book': 'Book', 'vendor-call': 'Call',
  'vendor-chase': 'Chase', 'vendor-pay': 'Pay', 'vendor-reconfirm': 'Reconfirm',
});
// Kinds that are declared for the shell's own rungs (the conflict card, the COI
// step) and that this table does not phrase: the shell speaks them itself.
export const SHELL_ASK_KINDS = Object.freeze(['coi']);
export function isKnownAskKind(k) {
  return Object.prototype.hasOwnProperty.call(ASK_KINDS, k)
    || Object.prototype.hasOwnProperty.call(VENDOR_ASK_VERBS, k)
    || SHELL_ASK_KINDS.includes(k);
}
// An item that declares no kind is asked by its declared DOMAIN, where the
// domain is a job (an item whose domain is not its job declares a kind or an ask).
const DOMAIN_KIND = { budget: 'budget', guests: 'guests', start: 'guests', date: 'date', food: 'menu' };

function vendorNoun(a, event) {
  const route = (a && (a.route || a.primaryRoute)) || {};
  const id = (a && a.vendorId != null) ? a.vendorId : route.vendorId;
  const v = id != null ? ((event && event.vendors) || []).find((x) => x && String(x.id) === String(id)) : null;
  const cat = String((v && (v.category || v.type)) || (a && a.vendorCategory) || '').toLowerCase();
  const key = cat ? Object.keys(HERO_NOUN).find((k) => cat.includes(k)) : null;
  return key ? HERO_NOUN[key] : 'vendor';
}
export function askForKind(kind, a, event) {
  if (Object.prototype.hasOwnProperty.call(ASK_KINDS, kind)) return ASK_KINDS[kind];
  if (Object.prototype.hasOwnProperty.call(VENDOR_ASK_VERBS, kind)) return VENDOR_ASK_VERBS[kind] + ' your ' + vendorNoun(a, event) + '.';
  return null;
}
// THE RULED FOOD CARD'S HEADLINE (polish, 11/22/2026). When the record line
// under it names the call beside its count ("Who cooks what? · 2 open", the
// owner's 11/21 iPad ruling), the headline must not repeat that question, and
// "Decide the menu." was wrong over a grill master or a cook/cater/potluck
// call. Pinned by theRuledFoodCardSaysItsCallOnce.test.js.
export function foodCallsAsk(n) {
  return Number(n) === 1 ? 'Make the food call.' : 'Make the food calls.';
}

export function heroAskFor(a, event) {
  try {
    // AN AUTHORED ASK ALWAYS WINS (2026-07-30). A surface that knows its own
    // job says so (`ask` on the raise); live case: the seating surface declares
    // domain 'guests', and "2 confirmed guests still need seats" was asked
    // "Add who's coming." An authored ask that normalizes to nothing falls
    // through (batch 11): the placeholder was its fallback, and it named nothing.
    if (a && a.ask) { const own = normalizeAsk(a.ask); if (own) return own; }
    // ── A LATE CHECKLIST STEP IS ASKED AS ONE (owner screenshot, 11/18/2026) ──
    // A late step is not a menu, budget or guest question; its card already
    // names it. A bunch of late steps led by a step is asked as a step too.
    // …in the step's own words (owner OK "Ok all", 12/3/2026, Guests audit
    // F-14): "Send the invite.", not "Catch up on this step." over it. The
    // generic line is kept for a step with no words of its own.
    if (a && a.taskId && a.category === 'decision') {
      // The card names the step in its title (CommandCenter, 12/3/2026), so the
      // title is spoken back as-is (never matched: heroAskReadsNoTitleWords);
      // `stepTitle` first when a producer carries it.
      const words = a.stepTitle || a.title;
      const own = words ? heroHeadline(words) : null;
      return own || catchUpFor(a, event);
    }
    if (a && a.category === 'compression' && a.leadIsStep) return catchUpFor(a, event);
    // THE DECLARED KIND (cause 1, part 2): the producer says what its item asks.
    if (a && a.askKind) { const k = askForKind(a.askKind, a, event); if (k) return k; }
    // ── A BUY LINE IS NOT A DECISION (PR #70, driven 2026-07-31) ──────────────
    // The foodFocus route points at an unbought LINE in the spread: an
    // execution item is answered as execution.
    // A buy step's route rides as `primaryRoute` (CommandCenter, playbook buys);
    // read it the same way vendorNoun does, or every buy falls to the title ladder.
    const buyRoute = a && (a.route || a.primaryRoute);
    if (buyRoute && buyRoute.foodFocus) {
      // The playbook's purchase category rides the buy task as `phase`: food and
      // beverage are the food; anything else on the list is a supply.
      const ph = String(a.phase || '').toLowerCase();
      if (ph === 'beverage') return ASK_KINDS['get-drinks'];
      return ASK_KINDS[ph && !['food', 'shopping'].includes(ph) ? 'get-supplies' : 'get-food'];
    }
    const d = String((a && a.domain) || '').toLowerCase();
    if (DOMAIN_KIND[d]) return ASK_KINDS[DOMAIN_KIND[d]];
    const t = String((a && a.title) || '').replace(/\.+$/, '').trim();
    // ── THE LAST RESORT NAMES THE ACT (2026-08-17) ────────────────────────
    // Nothing declared: the item speaks for itself. A short title is its own
    // ask (a long declarative title does not read as a hero: measured across
    // 39 playbooks x 7 stages, 221 of 273 heads carry a title over 26
    // characters and none is a question), else the authored CTA (house doctrine
    // requires a CTA to name the act). 'Go' is EXCLUDED: it is the shell's
    // routing sentinel, not host copy, and ctaNamesTheAct forbids a bare "Go.".
    const short = t.length <= 26 ? normalizeAsk(t + '.') : null;
    if (short) return short;
    const cta = String((a && (a.primaryCta || a.ctaLabel || a.cta)) || '').trim();
    if (cta && cta.toLowerCase() !== 'go') {
      const fromCta = normalizeAsk(/[.?!]$/.test(cta) ? cta : cta + '.');
      if (fromCta) return fromCta;
    }
    // A BUNDLE SPEAKS FOR ITS FIRST ITEM (audit 2 lane C P1-6, 11/22/2026):
    // "Your next step. · past its window · See all 5" named nothing. The first
    // item is the one "this one first" points at. Its own ask when it has a
    // specific one, else its own words — a generic "Catch up on this step."
    // names no step either.
    // …the LEAD it declares (`leadId`), the same child its decision identity is.
    const first = a && Array.isArray(a.items) && a.items.length ? ((a.leadId != null && a.items.find((x) => x && x.id === a.leadId)) || a.items[0]) : null;
    if (first) {
      const fa = heroAskFor(first, event);
      if (fa && fa !== 'Your next step.' && fa !== ASK_KINDS['catch-up']) return fa;
      const ft = heroHeadline(first.title);
      if (ft) return ft;
    }
    // A LONE ITEM NAMES ITSELF (batch 11, #229 Left). Only an item with no
    // words at all keeps the placeholder; there is nothing else to name.
    if (t) { const own = heroHeadline(t); if (own) return own; }
    return 'Your next step.';
  } catch { return 'Your next step.'; }
}

// ─── THE HEADLINE'S LENGTH: ONE RULE, ONE HOME (owner 12/16/2026, "does this copy fit nicely") ───────────────────────────────────────
// The headline of the Next step hero is the display line (canvas NV1-D: "Shop the list.", 46px, 800, centered, in a 576px plate: about 23
// characters a line). A step's words are a sentence or a paragraph (937 playbook steps; 677 run past 80 characters), and spoken whole the
// Cancun budget step set five lines of display type. The headline is at most HERO_HEAD_MAX characters, which is three lines at 46px in that plate
// (measured, test/everyHeroHeadlineIsShort.test.mjs): the step's first clause that fits, else its words cut at a word. The step's full
// words are not lost: the card under the headline (heroRecord) and the checklist carry them. Every producer of a headline goes through here
// (heroAskFor's step branch) and the census test calls the builder itself, so a longer string cannot reach the hero.
export const HERO_HEAD_MAX = 60;
// A clause break is a place to cut only past this many characters (a shorter lead is too little to be a headline).
const CLAUSE_MIN = 24;
// A STEP IS SAID ONCE (owner 1/2/2027, replaces the 60 limit for a step with no clause that fits it): the headline says the step whole, its first
// sentence up to HERO_WHOLE_MAX characters (four lines on a 390 phone). Only a longer sentence is cut at a word, and the card carries what was cut.
export const HERO_WHOLE_MAX = 120;
export function heroHeadline(words) {
  const text = String(words == null ? '' : words).replace(/\.+$/, '').trim();
  const max = HERO_HEAD_MAX - 1;  // minus the closing mark
  let lead = shortLead(text, max, max);
  // A HEADLINE NAMES THE ACT, NEVER ONLY ITS CONDITION (owner screenshot 11/18/2026 class; "If it is not at your place." named no act). When the clause that
  // fits is just a leading If/When/Before/After clause, the headline is the act after its comma, cut at that act's first clause break; heroRecord keeps the condition.
  const sp = splitLeadingCondition(text);
  if (sp && (lead === sp.condition || /…$/.test(lead))) { const act = shortLead(sp.act, max, max, true); lead = act.charAt(0).toUpperCase() + act.slice(1); }
  if (/…$/.test(lead)) {
    const whole = firstSentence(text);
    lead = whole.length <= HERO_WHOLE_MAX ? whole : shortLead(text, HERO_WHOLE_MAX, HERO_WHOLE_MAX);
  }
  return lead ? normalizeAsk(/…$/.test(lead) ? lead : lead + '.') : null;
}
// "If it is not at your place, walk the kitchen: …" -> { condition: 'If it is not at your place', act: 'walk the kitchen: …' }. A condition has no colon (a
// lead like "Before the meal: gather everyone" is already its act) and stays inside its sentence.
const LEADING_CONDITION = /^((?:if|when|before|after|unless|once|while|until|whether)\b[^:,.]*),\s+(?=\S)/i;
export function splitLeadingCondition(text) {
  const t = String(text || '').trim();
  const m = LEADING_CONDITION.exec(t);
  return m ? { condition: m[1], act: t.slice(m[0].length) } : null;
}
// The first sentence of a step's words, kept to a title: cut at a clause, else at a word, past `max` (90). A step whose words are one short line is
// returned whole. A cut never lands inside an open quotation (an example in quotes keeps its close), so that case may run to `hard` (140).
export function shortLead(text, max = 90, hard = 140, first = false) {
  const words = firstSentence(text);
  if (words.length <= max) return words;
  if (/[“"]/.test(words) && words.length <= hard) return words;   // a quoted example is part of its step; it stays whole
  const inQuote = (s) => ((s.match(/["“”]/g) || []).length % 2) === 1;
  const head = words.slice(0, max + 20);
  let best = null;
  for (const mm of head.matchAll(/(?:: | — |; |, | \()/g)) if (mm.index >= CLAUSE_MIN && mm.index <= max && !inQuote(words.slice(0, mm.index)) && !/^[“"]/.test(words.slice(mm.index + mm[0].length)) && (!first || best == null)) best = mm.index;
  if (best != null) return words.slice(0, best);
  let cut = words.slice(0, max).replace(/\s+\S*$/, '').replace(/[,;:\s]+$/, '');
  if (inQuote(cut)) return words.length <= hard ? words : words.slice(0, hard).replace(/\s+\S*$/, '') + '…';
  return cut + '…';
}
// The record the panel names — only when it adds info beyond the ask (dedup:
// the ask owns the VERB, the panel owns the NOUN).
export function heroRecord(a, ask) {
  try {
    const t = String((a && a.title) || '').replace(/\.+$/, '').trim();
    // Strip the leading verb AND the surrounding quotes: a decision-board "call" arrives
    // titled Resolve "the label", and dropping only the verb left the bare "quoted" name
    // showing in the hero (host "why is this in quotes" 2026-07-18).
    // THE HEADLINE IS THE STEP'S TITLE, NEVER ITS PARAGRAPH (owner 12/13/2026, Cancun hero: "With the airline directly if you can. For a ticket
    // bought at least seven days before departure, the airline must let you cancel for a full refund…" over "Open the airports"). A playbook
    // step carries its sources in the same string as its act, so the record is the first sentence only, kept short; and a verb is dropped
    // only when what follows is a noun phrase ("Book the flights" -> "The flights"), never a preposition ("Book with the airline" lost its verb).
    // The headline already spoke the step's first clause (heroHeadline): the line under it carries only what the headline left out ("Decide
    // the budget together first." over "A number you both agree to and will stick to, before you pick the destination"), never the same words twice.
    const stem = String(ask || '').replace(/[.?!…]+$/, '').trim();
    // The headline spoke the ACT after a leading condition (heroHeadline), so the line under it is the condition and nothing the headline said twice.
    // A headline that said more than the record's short window (a step said whole) is read against the step's whole first sentence instead.
    const short = shortLead(t);
    const full = stem.length > short.replace(/…$/, '').length ? firstSentence(t) : short;
    const sp = splitLeadingCondition(full);
    const whole = sp && stem.length >= 12 && sp.act.toLowerCase().startsWith(stem.toLowerCase()) ? sp.condition : full;
    const spent = stem.length >= 12 && whole.toLowerCase().startsWith(stem.toLowerCase());
    const rest = spent ? whole.slice(stem.length).replace(/^[\s:;,—–-]+/, '') : '';
    if (spent && !rest) return null;
    const lead = spent ? shortLead(rest.charAt(0).toUpperCase() + rest.slice(1)) : shortLead(whole);
    const bare = spent ? lead : /^(?:confirm|book|call|pay|chase|set|plan|add|decide|pick|reconfirm|nudge|ask|fix|buy|resolve|settle)\s+(?!(?:with|to|on|in|for|at|by|from|up|out|off|over|about|after|before|and|or)\b)/i.test(lead)
      ? lead.replace(/^(?:confirm|book|call|pay|chase|set|plan|add|decide|pick|reconfirm|nudge|ask|fix|buy|resolve|settle)\s+/i, '') : lead;
    // Only a WHOLLY quoted name loses its quotes. A title that ends in a quoted
    // example keeps its closing mark (owner's phone, 11/19/2026: '…someone at
    // the table is allergic' lost its close quote on the board).
    const record = (/^["“'](.*)["”']$/.test(bare.trim()) ? bare.trim().slice(1, -1) : bare).trim();
    // BOTH sides normalize IDENTICALLY (ruling C, 2026-07-30). The ask was punctuation-
    // stripped and the record was not, so a record token still wearing its punctuation
    // ("outdoor?", "chicken,") could never match the clean ask token it duplicates —
    // adds === true, and the title re-spoke the ask. Asymmetric normalization is the same
    // ask-twice defect as the two-derivations bug, one layer down.
    const tok = (s) => String(s || '').toLowerCase().replace(/[^a-z\s’']/g, '').split(/\s+/).filter(Boolean);
    const askTok = new Set(tok(ask));
    const adds = tok(record).some(w => w.length > 2 && !askTok.has(w));
    return adds ? record.charAt(0).toUpperCase() + record.slice(1) : null;
  } catch { return null; }
}
