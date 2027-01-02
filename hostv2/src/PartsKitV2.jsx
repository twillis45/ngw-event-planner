// ─── A PAGE FOR EACH PLAN PART, IN HOSTV2 (owner, 11/29/2026: "Use your
// recommendations to finish the development"; renders
// https://claude.ai/artifact/FgRvZoqgSx56wfua5etj1m) ───────────────────────────
// Food, Venue and Your money as the Guests kit's page shape
// (src/guestsKit/PartPage.jsx), behind ?parts=new. Each reads its path from the
// shared engine (lib/partPath, lib/partPaths) and the plan the shell already
// holds (its food plan, its spending memo), so the page and the sheet agree.
//
// Nothing the old sheets do is lost (test/partFeatureMap.json): what the page
// doesn't hold itself opens the old sheet's own section over the page ("one tap
// down"), and its Back returns here, the way the Guests kit started (G2c-2a).
import NeuTip from './NeuTip.jsx';
import { tipKind, tippable } from '@app/lib/tips';
import { PICK_ALL } from './pickAll.js';
import { GuestsKey } from './GuestPanel.jsx';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useKitBox } from './GuestsKitV2.jsx';
import PartPage, { PartRows, ChoiceQuestion, EngineBlock } from '@app/guestsKit/PartPage.jsx';
import { useLayout } from '@app/guestsKit/layout.js';
import { groupMoney } from '@app/lib/shoppingSpent';
import { partPath, stepReading } from '@app/lib/partPath';
import { NOTHING_PRICED, shortPick, engineChoice } from '@app/lib/partPaths';
import NeuBringTokens from './NeuBringTokens.jsx';
import NeuBoughtBar from './NeuBoughtBar.jsx';
import { foodStepWhy } from '@app/lib/foodStepWhy';
import { noKitchenWords } from '@app/lib/stayTypes';
import { foodPageSub } from '@app/lib/sectionDirectory';
import { FOOD_LABEL } from '@app/lib/foodWords';
import { groceriesAsked } from '@app/lib/tripFood';
import NeuNoKitchen from './NeuNoKitchen.jsx';
import NeuDietReopen from './NeuDietReopen.jsx';
import { dietReopen } from '@app/lib/dietReopen';
import { notedRepliesPatch } from '@app/lib/dietRows';
import { repliesNotedReceipt } from '@app/lib/playbooks';
import { contactHref } from './ContactLink.jsx';
import NeuMenuCalls, { menuCallsOf, menuCallsKeyLabel, settleAllPatch, pickedCalls, tidyPick } from './NeuMenuCalls.jsx';
import { moneyFigures, moneyBar, moneyText, headroomLabel, MONEY_LABELS, expectedLabel, expectedPhrase, costsSubline, wellFillsText, shareOfText, beforeMealText } from '@app/lib/moneyFigures';
import { sliceExtents } from '@app/lib/sliceFloor';
import { sourcingTier } from '@app/lib/sourcing';
import { settleChoicePatch } from '@app/lib/choiceProvenance';
import { allInTotal, foodTotalReading, costRowIsEstimate, paidRowWords, unpricedRowWords } from '@app/lib/planCosts';
import { foodLeadReading } from '@app/lib/tripFood';
import { formatCurrency, formatMoney } from '@app/lib/currency';
import { withPickedWays } from '@app/lib/budgetRecovery';
import { confirmVenue, venueKindsFor, venueKindQuestion, stayHereAsk } from '@app/lib/venueFor';
import { unparkVenuePatch } from '@app/lib/venuePark';
import { sponsorsOf, SPONSOR_TYPES } from '@app/lib/sponsors';
import { sizingRange, isPairEvent } from '@app/lib/playbooks';
import { NATIONAL_NOTE } from '@app/lib/nationalNote';
import SecondPlaceRow from './SecondPlaceRow.jsx';
import VendorsPartPage, { VENDORS_TITLE } from './VendorsPartPage.jsx';
import TripBookings from './TripBookings.jsx';
import { isTripType, rowVoice } from '@app/lib/sectionDirectory';
import { tripWord } from '@app/lib/tripCopy';
import CallsPartPage, { CALLS_TITLE } from './CallsPartPage.jsx';
import DatePartPage, { DATE_TITLE } from './DatePartPage.jsx';
import SpacePartPage, { SPACE_TITLE } from './SpacePartPage.jsx';
import HelpersPartPage, { HELPERS_TITLE } from './HelpersPartPage.jsx';
import SeatingPartPage, { SEATING_TITLE } from './SeatingPartPage.jsx';
import ChecklistPartPage, { CHECKLIST_TITLE } from './ChecklistPartPage.jsx';
import RisksPartPage, { RISKS_TITLE } from './RisksPartPage.jsx';
import MeaningPartPage, { MEANING_TITLE } from './MeaningPartPage.jsx';
import { engineGo } from './partsEngine.js';
import { partPathFor, pathStatus, foodAskKey } from './partPathFor.js';
import DoneCard, { neuIsOn } from './DoneCard.jsx';
import { neuOn } from './neuMode.js';
import { useBx } from './NeuBx.jsx';
import { Glyph } from './glyphs.jsx';
import { foodDoneCopy, venueDoneCopy, moneyDoneCopy } from './partDone.js';
import NeuVenuePage, { aboutPlaceSub } from './NeuVenuePage.jsx';
import NeuNotInTotal from './NeuNotInTotal.jsx';
import { NeuStepCard, NeuQuestionPlate, NeuStartToFinish, NeuListWell, NeuBringing, NeuWellLegend } from './NeuVpParts.jsx';
import { bringingRows, everyoneBringsLine } from '@app/lib/foodBringing';
import '@app/guestsKit/kit.css';
import './guestsKitSkin.css';
import { onRail } from './deskArrival.js';

// A trip names these pages by its voiced door (sectionDirectory VOICE), not the party's title.
const VOICED_PAGE = { food: 'food', venue: 'venue', vendors: 'vendors', space: 'space' };
export const pageTitle = (page, ev) => ((VOICED_PAGE[page] && rowVoice(ev, VOICED_PAGE[page])) || {}).label || PART_TITLE[page];
export const PART_TITLE = { food: FOOD_LABEL, venue: 'Venue', money: 'Your money', vendors: VENDORS_TITLE, calls: CALLS_TITLE, checklist: CHECKLIST_TITLE, date: DATE_TITLE, space: SPACE_TITLE, helpers: HELPERS_TITLE, seating: SEATING_TITLE, risks: RISKS_TITLE, meaning: MEANING_TITLE };
const back = <Glyph name="chevron" back size={20} />;
const usd = (n) => formatCurrency(Math.round(Number(n) || 0));
const range = (lo, hi) => (Math.round(lo) === Math.round(hi) ? usd(lo) : usd(lo) + '–' + usd(hi));
const cap = (t) => { const x = String(t || ''); return x.charAt(0).toUpperCase() + x.slice(1); };
// Where a cost row's figure comes from, in her words (budget audit classes F, H):
// a booked vendor's price is firm; an estimate says "est." after its figure.
const SOURCE = { vendor: 'Booked price', budget: 'Added by you', estimate: '', price: 'Your price' };

// A PART FINISHES, AND HANDS OVER: DoneCard.jsx (shared by every part's page).

// ── THE FOOD PAGE ────────────────────────────────────────────────────────────
function FoodPage({ event, save, foodPlan, noKitchen, capacity, shop, engine: engineIn, a, common, hero, foodReading = null, onBack = null }) {
  const layout = useLayout();
  // An open menu call with no pick of ours opens the choices (the style question among them), not the board's food sheet.
  const engine = engineIn && engineIn.lead && engineIn.lead.step === 'menu' && !engineIn.lead.pick ? { ...engineIn, lead: { ...engineIn.lead, go: a.choices } } : engineIn;
  // The page's path, from the one builder the sidebar's status reads (partPathFor).
  const { s, path } = partPathFor('food', { event, foodPlan, noKitchen, engine });
  const fp = foodPlan || {};
  const call = s.approachCall;
  const pick = (opt) => save({ patch: settleChoicePatch(event, call.id, opt, 'host', call), msg: 'Food: ' + shortPick(opt) + '.' });
  // The engine's pick for the call, lit, with its reason beside it (boardDecisionND).
  const choice = call ? engineChoice(event, call.id) : null;
  const proposed = choice && choice.proposed ? choice.proposed.value : null;
  const qOptions = s.qs[0] === 'approach' && call ? ((choice && choice.options) || call.options || []).map((o) => ({ label: shortPick(o), sub: shortPick(o) !== o ? o : '', on: o === proposed, pick: o === proposed, onPick: () => pick(o) })) : null;
  const qWhy = choice && choice.proposed ? choice.proposed.why : null;
  const questionEl = qOptions ? <ChoiceQuestion q="How is the food happening?" fine="You can change this later." why={qWhy} options={qOptions} /> : null;
  const askKey = foodAskKey(event, s);   // the one reader of the key's words: the row on Your plan lights the same (partPathFor litKeyFor)
  const questionAction = askKey && proposed ? { label: askKey, go: () => pick(proposed) } : null;
  // The list, by group (the sheet's own count: what she buys, skipped lines aside).
  const items = (fp.list || []).filter((it) => it && !(it.broughtByCommunity && !it.skipped));
  const got = event.foodGot || {};
  const groupRows = noKitchen ? [] : (fp.groups || []).map((g) => {
    const act = items.filter((it) => (it.group || 'Other') === g && !it.skipped);
    if (!act.length) return null;
    const lo = act.reduce((t, it) => t + (it.locked != null ? Number(it.locked) : Number(it.low) || 0), 0);
    const hi = act.reduce((t, it) => t + (it.locked != null ? Number(it.locked) : Number(it.high) || 0), 0);
    const what = /suppl/i.test(g) ? 'Decor, cleanup and rentals · ' : '';
    return { key: 'group-' + g, label: g, sub: what + (lo || hi ? 'about ' + range(lo, hi) : ''), val: act.filter((it) => got[it.id]).length + ' of ' + act.length, go: a.list };
  });
  // W3 (canvas, ?neu=1, phone): two or three open menu calls sit together on the page, and the lit key takes every pick.
  // Nothing else on the page moves: the path, the list and Bringing stay, and the menu step still opens the sheet.
  // C24 (canvas, ?neu=1): a reply that adds a need after Dietary needs was noted says so, at the head of the page.
  const reopen = neuIsOn() && !s.qs.length ? dietReopen(event, fp) : null;
  const menuCalls = neuIsOn() && !noKitchen && !s.qs.length && path.current === 'menu' ? menuCallsOf(event, s.menuOpen, fp) : null;
  // W4, W9 (canvas, ?neu=1, phone): the next step says what is true now, under the page's lead.
  const stepWhy = neuIsOn() && !noKitchen && !s.qs.length && !menuCalls
    ? foodStepWhy(path.current, s, items.map((it) => ({ item: it.item, low: it.low, high: it.high, skipped: it.skipped, got: !!got[it.id], locked: it.locked }))) : null;
  const boughtCash = neuIsOn() ? groupMoney(event, items) : null;   // the list's own count: paid is only what she typed (ruling 1, 12/16)
  // W4, W6, W9 (phone boards): the step is the page's Next-step plate, its key inside it (one lit key, so the docked key goes).
  const plate = neuIsOn() && layout === 'phone' && !noKitchen && !s.qs.length && !menuCalls && !reopen && !!path.action && ['diet', 'bring', 'list', 'bought'].includes(path.current) && pathStatus(path) !== 'done';
  // The sheet's own reading (lib/planCosts foodTotalReading): one figure, one sentence, gear on its own line.
  const food = fp.hasRealCount ? (() => { try { return foodTotalReading({ event, foodPlan: fp, capacity, allIn: allInTotal(fp, capacity), plan: shop.plan, storeTotals: shop.storeTotals, fmt: formatCurrency }); } catch { return null; } })() : null;
  const priced = !!(food && food.high > 0);
  // The guess line is for a count that is a guess. A real count with nothing priced yet says that (a couple's 2 is not a "typical guess"), and a stay with no
  // kitchen has no estimate to explain, so it says nothing (couples-meals neighbor check, 12/16/2026).
  // ON A TRIP THE LINE IS THE REASON "Food across the trip" READS: foodLeadReading (tripFood), never a line of its own (owner 12/16/2026).
  const says = foodLeadReading(foodReading, priced || !!(food && food.gear));
  const how = says !== 'included' && !(food && food.state === 'paid');
  const dietKey = neuIsOn() && (event.guests || []).length > 0;
  const lead = !s.qs.length && !noKitchen && says !== 'none' && (
    <p className="fine" data-part-lead>
      {says === 'included' ? 'Included in the stay. ' : priced ? <>{hero ? cap(food.sentence) : <><b>{food.figure}</b> {food.sentence}</>}. </> : fp.hasRealCount ? (food && food.gear ? '' : NOTHING_PRICED + ' ') : 'Sized to a typical guess until you have a count. '}
      {food && food.gear ? <><br /><button className="link" onClick={a.toBring}>{food.gear.words}</button><br /></> : null}
      {how ? <button className="link" data-how onClick={a.estimate}>How we got this</button> : null}{dietKey ? <>{how ? ' · ' : null}<GuestsKey filter="dietary" label="Guests and what they eat" /></> : null}
    </p>
  );
  // A PART FINISHES, AND HANDS OVER (behind ?neu=1; partDone.js, canvas WM1): every step
  // done, the page says what that means in words, names who is bringing what, and
  // points at the engine's next step, with one key back to it.
  const doneCopy = neuIsOn() && !s.qs.length && pathStatus(path) === 'done' ? foodDoneCopy({ s, rows: bringingRows(fp), lead: engine && (engine.lead || engine.planNext) }) : null;
  // With everything bought, the card that hands over does not take the total's words off the page.
  const handoff = doneCopy ? <>{food && food.done ? lead : null}<DoneCard copy={doneCopy} part="food" onBack={onBack} /></> : null;
  const tier = (fp.sourcingTiers || []).length ? (() => { try { return sourcingTier(event.sourcing); } catch { return null; } })() : null;
  // ONE GATE for the sourcing row (a grocery tier is a shopping answer): it is withheld whenever the stay has no kitchen (stayTypes.noKitchenWords),
  // and on a trip until a meal is cooked in (tripFood.groceriesAsked).
  const showSourcing = !!tier && !(noKitchen && noKitchenWords(event).hideSourcing) && groceriesAsked(event);
  const sourcingEl = showSourcing && <PartRows data="sourcing" rows={[{ key: 'sourcing-row', label: 'How it’s sourced', sub: event.sourcing ? tier.note : 'Our pick · ' + tier.note, val: tier.label, go: a.sourcing }]} />;
  const tapMap = { approach: a.choices, menu: a.choices, diet: a.diet, bring: a.bring, list: a.list, bought: a.list };
  const goMap = { menu: a.choices, diet: a.diet, bring: a.bring, add: a.add, shop: a.shop, ...engineGo(engine) };
  // PAST 600PX (canvas FD-D, FD-IL, FD-IP): the next step as one lit key with the path under it; the list and who is bringing what beside it.
  // W3: with the menu calls drawn together, the one key takes every pick (path.action and go carry it, at every width).
  const pathX = menuCalls ? { ...path, action: { ...path.action, kind: 'menu-all', label: menuCallsKeyLabel(menuCalls) } } : path;
  const goX = menuCalls ? { ...goMap, 'menu-all': () => save({ patch: settleAllPatch(event, menuCalls), msg: 'Food: ' + pickedCalls(menuCalls).map((c) => tidyPick(c.proposed)).join(' and ') + '.' }) } : goMap;
  const stepGo = pathX.action ? goX[pathX.action.kind] : null;
  // The question, past 600px (FD-D, FD-IL), is the same composition: the question on the step plate with its answers and the one lit key inside it.
  const wideQ = neuIsOn() && layout !== 'phone' && !!qOptions && !noKitchen;
  const wide = wideQ || (neuIsOn() && layout !== 'phone' && !s.qs.length && !doneCopy && !noKitchen && !!stepGo);
  // C24 (canvas, ?neu=1, phone): the page's two keys under the card are "Tell the N bringers" and the one lit "Noted", so the docked key goes.
  // ASSUMPTION: "Noted" writes the same patch as "That's everyone, noted"; "Tell the N" hands a draft (the need, never the guest's name) to the share sheet or Messages and sends nothing itself.
  const reopenKeys = !!reopen && !wide && !menuCalls;
  const tellBringers = () => {
    if (!reopen || !reopen.tell) return;
    const text = reopen.tell.text;
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') navigator.share({ text }).catch(() => {});
      else window.location.href = contactHref('text', '', { anyone: true, body: text });
    } catch { /* the draft stays on the page */ }
  };
  const wideAfter = wide ? (() => {
    const now = path.steps.find((x) => x.state === 'now');
    const eLead = engine && engine.lead && (!engine.lead.step || engine.lead.step === path.current) ? engine.lead : null;
    // W4, W9, W6 (no wide board: ASSUMPTION): the phone sentence leads, the engine's reason follows it, as on W9's board.
    const why = [stepWhy, (eLead && eLead.reason) || (!stepWhy && now && stepReading(now)) || null].filter(Boolean).join(' ') || null;
    const bring = bringingRows(fp);
    const acts = items.filter((it) => !it.skipped);
    const first = (fp.groups || []).find((g) => acts.some((it) => (it.group || 'Other') === g && !got[it.id]));
    const lines = {};
    if (first) lines['group-' + first] = acts.filter((it) => (it.group || 'Other') === first && !got[it.id]).slice(0, 3)
      .map((it) => ({ id: it.id, item: it.item, sub: [it.qty, it.unit].filter(Boolean).join(' ') || null, price: it.locked != null ? usd(it.locked) : (Number(it.low) || Number(it.high)) ? 'about ' + range(Number(it.low) || 0, Number(it.high) || 0) : null }));
    return (
      <div className="neu-vp-cols" data-vp="food">
        <div className="neu-vp-col neu-vp-a">
          {wideQ
            ? <NeuQuestionPlate kicker={pageTitle('food', event) + (now ? ' · ' + now.label : '')} q="How is the food happening?" options={qOptions} why={qWhy} fine="You can change this later." keyLabel={questionAction ? questionAction.label : null} onKey={questionAction ? questionAction.go : null} />
            : <NeuStepCard kicker={pageTitle('food', event) + (now ? ' · ' + now.label : '')} title={pathX.action.label} why={why} keyLabel={pathX.action.label} onKey={stepGo} />}
          {menuCalls ? <NeuMenuCalls event={event} calls={menuCalls} save={save} onOpen={a.choices} /> : null}
          <NeuStartToFinish steps={path.steps} tap={tapMap} heading="Your food, start to finish" />
        </div>
        <div className="neu-vp-col neu-vp-b">
          {reopen ? <NeuDietReopen copy={reopen} /> : null}
          <div className="neu-vp-est">
            {hero ? <p className="neu-vp-fig" data-part-hero data-neu-done={hero.done ? '' : undefined} role="heading" aria-level={2}>{hero.figure}</p> : null}
            {lead || null}
          </div>
          {sourcingEl}
          <NeuListWell groups={groupRows.filter(Boolean)} lines={lines} bought={acts.filter((it) => got[it.id]).length} total={acts.length} onOpen={a.list} />
          <NeuBringing rows={bring} named={bring.filter((r) => r.broughtBy).length} own={everyoneBringsLine(fp)} onOpen={a.bringDish || a.bring} />
          {a.trip && <PartRows data="trip" rows={[{ key: 'trip', label: 'Food across the trip', go: a.trip }]} />}
        </div>
      </div>
    );
  })() : null;
  const after = (<>
    <EngineBlock engine={engine} path={path} />
    {showSourcing && <PartRows data="sourcing" rows={[{ key: 'sourcing-row', label: 'How it’s sourced', sub: event.sourcing ? tier.note : 'Our pick · ' + tier.note, val: tier.label, go: a.sourcing }]} />}
    {noKitchen && (neuIsOn()
      ? <NeuNoKitchen card={noKitchenWords(event).card} onBring={a.bring} onCaterer={a.vendors} />
      : <p className="fine" data-no-kitchen>{noKitchenWords(event).line}</p>)}
    {groupRows.some(Boolean) && <><h2 className="psh">The list</h2><PartRows rows={groupRows} data="groups" /></>}
    {a.trip && <PartRows data="trip" rows={[{ key: 'trip', label: 'Food across the trip', go: a.trip }]} />}
  </>);
  return (
    <PartPage {...common} pathAside={wide ? false : common.pathAside} actionOff={wide || plate || reopenKeys || common.actionOff} hidePath={wide} part="food" sub={wide ? '' : foodPageSub(event)} question={wideQ ? null : s.qs[0] || null} questionEl={questionEl} questionAction={questionAction} hero={wide ? null : hero}
      lead={wide ? null : menuCalls ? <>{reopen && <NeuDietReopen copy={reopen} />}<NeuMenuCalls event={event} calls={menuCalls} save={save} onOpen={a.choices} />{lead}</> : reopen ? <><NeuDietReopen copy={reopen} {...(reopenKeys ? { onNoted: () => save({ patch: notedRepliesPatch(event), msg: repliesNotedReceipt(event) }), onTell: tellBringers } : {})} />{handoff || lead}{stepWhy && <p className="fine" data-step-why>{stepWhy}</p>}</> : handoff || (plate ? <>{lead}<NeuStepCard phone kicker="Next step" title={path.action.label + '.'} why={stepWhy} keyLabel={path.action.label} partAction={path.action.kind} onKey={stepGo}>{path.current === 'bring' ? <NeuBringTokens rows={bringingRows(fp)} onOpen={a.bringDish || a.bring} /> : (path.current === 'list' || path.current === 'bought') ? <NeuBoughtBar bought={s.bought} total={s.lines} money={boughtCash} /> : null}</NeuStepCard></> : lead)} heading="Your food, start to finish"
      path={pathX}
      tap={tapMap}
      go={goX}
      after={wide ? wideAfter : after} moreTitle={pageTitle('food', event)}
      more={[
        noKitchen ? [] : [
          { key: 'copy', label: 'Copy the shopping list', go: a.copyList },
          { key: 'instacart', label: 'Search on Instacart', go: a.instacart },
          { key: 'prices', label: 'Check store prices', go: a.list },
          { key: 'share', label: 'Share, print or email the list', go: a.list },
        ],
        [
          { key: 'add', label: 'Add an item you’re bringing or buying', go: a.add },
          showSourcing ? { key: 'sourcing', label: 'How it’s sourced', go: a.sourcing } : null,
          { key: 'everything', label: 'Everything on one page', sub: 'The full list, each item’s amount, price and store', go: a.everything },
        ],
      ]} />
  );
}

// ── VENUE ────────────────────────────────────────────────────────────────────
function VenuePage({ event, save, engine, a, common, onBack = null, risks = null }) {
  const { s, path } = partPathFor('venue', { event, engine });
  const vDone = neuIsOn() && !s.qs.length && pathStatus(path) === 'done' ? venueDoneCopy({ s, lead: engine && (engine.lead || engine.planNext) }) : null;
  const vf = s.vf;
  const q = s.qs[0] || null;
  // The kind is asked first and may come before any place is named (owner 12/20/2026): then the capture sits with it.
  const whereBlock = (<>
    <h2 className="gk-q">Where is it?</h2>
    <div className="partcapture" data-venue-capture>{a.capture}</div>
    <p className="fine">{tripWord(event, 'placeNote', 'A name or a street address. Invites, maps and the weather read from it.')}</p>
  </>);
  const kindOptions = venueKindsFor(event).map((x) => ({ label: x.label, sub: x.sub, onPick: () => save({ patch: confirmVenue(event, { kind: x.value }), msg: x.msg }) }));
  const questionEl = q === 'where' ? whereBlock : q === 'kind' ? (vf.display
    ? <ChoiceQuestion q={venueKindQuestion(vf.name || vf.display, event)} options={kindOptions} />
    : <>{whereBlock}<ChoiceQuestion q={venueKindQuestion(null, event)} options={kindOptions} /></>
  ) : null;
  const unpark = () => save({ patch: unparkVenuePatch(event), msg: 'The venue is back on your list.' });
  const venueMore = [[
    { key: 'change', label: vf.display ? 'Change the place' : 'Add the place', go: a.venue },
    // a plan for two has no space door (lib/sectionDirectory)
    ...(isPairEvent(event) ? [] : [{ key: 'space-sheet', label: 'Gear', go: a.gear }]),
    { key: 'everything', label: 'Everything on one page', go: a.venue },
  ]];
  // THE DEPTH LOOK (?neu=1, canvas VN1-VN7, HO1): its own page; the path, the writes and the sheets are this page's.
  if (neuIsOn()) return <NeuVenuePage event={event} save={save} engine={engine} a={a} common={common} s={s} path={path} onBack={onBack} unpark={unpark} vDone={vDone} more={venueMore} risks={risks} />;
  const stayAsk = a.stay && !a.stayLocked && !q ? stayHereAsk(event, vf) : null;
  // on the page whatever Venue is still asking (GEAR.md risk 1)
  const aboutRow = <PartRows data="about" rows={[{ key: 'about', label: 'About the place', sub: aboutPlaceSub(event), go: () => a.space() }]} />;
  const after = (<>
    {stayAsk && <ChoiceQuestion q={stayAsk.question} options={stayAsk.answers.map((x) => ({ label: x.label, onPick: () => save(x) }))} />}
    <SecondPlaceRow event={event} save={save} />
    <EngineBlock engine={engine} />
    {s.place.items.length > 0 && vf.display && (neuIsOn()
      // THE SPACE FOLDS (owner 12/10, "what about collapsible like with neumorphism?"): one raised
      // row says how many are left to check; it opens to the rows in place.
      ? <details className="neu-fold" data-fold="space">
          <summary className="neu-fold-h"><span>The space</span><span className="neu-fold-n">{s.place.items.length} to check</span></summary>
          <PartRows data="space" rows={s.place.items.map((x, i) => ({ key: 'space-' + x, label: x, val: 'To check', go: () => a.space((s.place.keys || [])[i]) }))} />
        </details>
      : <><h2 className="psh">The space</h2>
      <PartRows data="space" rows={s.place.items.map((x, i) => ({ key: 'space-' + x, label: x, val: 'To check', go: () => a.space((s.place.keys || [])[i]) }))} /></>)}
    <EngineBlock engine={engine} path={path} />
    {/* G63 (owner ruling 11/19/2026): the row says what its tap opens. Locked,
        it opens the Pass sheet and says so; open, it names the search. */}
    {a.stay && <PartRows data="stay" rows={[{ key: 'stay', label: a.stayLocked ? 'Where everyone stays — with the Pass' : 'Where everyone stays',
      sub: a.stayLocked ? undefined : a.stayDoor || undefined, val: a.stayName || 'Not picked yet', go: a.stay }]} />}
    {aboutRow}
  </>);
  return (
    <PartPage {...common} part="venue" sub={tripWord(event, 'placeNote', 'Invites, maps, weather and the rain note all read from it.')} question={q} questionEl={questionEl}
      hero={vf.display ? { figure: vf.name || vf.display } : null}
      guide={vDone ? <DoneCard copy={vDone} part="venue" onBack={onBack} /> : vf.display ? (vf.address && vf.address !== (vf.name || vf.display) ? vf.address : vf.townLine) || null : null}
      heading="Your venue, start to finish" path={path}
      tap={{ where: a.venue, address: a.venue, space: a.space, booked: vf.isHome ? a.venue : a.vendors }}
      go={{ where: a.venue, address: a.venue, space: a.space, book: a.vendors, kind: () => save({ patch: confirmVenue(event, { kind: 'home' }), msg: 'Confirmed: the party is at a private home.' }), unpark, ...engineGo(engine) }}
      after={after} underQuestion={aboutRow} moreTitle={pageTitle('venue', event)}
      more={[[
        { key: 'change', label: vf.display ? 'Change the place' : 'Add the place', go: a.venue },
        // a plan for two has no space door (lib/sectionDirectory)
        ...(isPairEvent(event) ? [] : [{ key: 'space-sheet', label: 'Gear', go: a.gear }]),
        { key: 'everything', label: 'Everything on one page', go: a.venue },
      ]]} />
  );
}

// ── YOUR MONEY, THE WELL (behind ?neu=1; canvas MN7, MN6, MN9) ───────────────
// A carved well that fills, band by band, to what it should cost, with your
// budget as a line across it. Every figure is real: planned and expected from
// moneyFigures, the bands from the page's own costRows, spent and owed from the
// same money model the steps read. More than five lines fold the smallest into
// "Everything else" (their real sum) so the legend stays a legend.
const WELL_FILL = 0.89;   // the line sits at 89% of the well's inner height, like the canvas
const wellBands = (rows) => {
  const live = (rows || []).map((r) => ({ label: cap(r.label), est: Number(r.est) || 0, go: r.go || null, members: [r] })).filter((r) => r.est > 0);
  if (live.length <= 5) return live;
  const keep = new Set([...live].sort((x, y) => y.est - x.est).slice(0, 4));
  const rest = live.filter((r) => !keep.has(r));
  return [...live.filter((r) => keep.has(r)), { label: 'Everything else', est: rest.reduce((n, r) => n + r.est, 0), go: null, members: rest.flatMap((r) => r.members) }];
};
const chevron = <Glyph name="chevron" size={12} className="neu-wr-chev" />;
function MoneyWell({ mf, rows, owed, a, foot = null, sized = null, event = null, national = false }) {
  const phone = useLayout() === 'phone';   // on a phone, over budget, the way-back keys stand BESIDE the well as canvas MN11 draws them; the legend moves under
  // The well is narrow and tall with its legend beside it at every width (canvas MN7 at 390, MN-D and MN-IL wider); the legend's rows are its controls, so the picture's bands are not 10px buttons, and no name is laid over a band (owner 12/13/2026: the phone's money graph was not presented well).
  const Band = 'span';
  const bands = wellBands(rows);
  // FILTER AND SWITCH (owner 12/10 8:31, "should be able to filter and switch views"):
  // tap a band or its legend row to pick it (the rest step back, and its own row
  // opens what it is); the tray switches the well for the lines, line by line (MN6).
  const [pick, setPick] = useState(null);
  const [view, setView] = useState('well');
  const picked = bands.find((b) => b.label === pick) || null;
  const toggle = (label) => setPick((p) => (p === label ? null : label));
  const total = bands.reduce((n, b) => n + b.est, 0);
  const scale = Math.max(mf.planned, mf.expected, total) || 1;
  const pct = (x) => Math.round((x / scale) * WELL_FILL * 1000) / 10;
  // Biggest at the bottom: the deepest grey carries the most money.
  const sorted = [...bands].sort((x, y) => y.est - x.est);
  // THE SMALL SLICE RULE (lib/sliceFloor): a band under 2% of the scale is drawn at 2%, the lift taken from the bigger bands, so the stack still ends where its total ends.
  const heights = sliceExtents(sorted.map((b) => b.est), scale, WELL_FILL * 100);
  // The ways back under: the recovery engine's own (real savings, or a talk with no figure), three at most,
  // only while the plan is expected over its budget.
  const rec = a.recovery;
  const over = mf.planned > 0 && mf.expected > mf.planned;
  const offered = over && rec && rec.status === 'recovery_available' && Array.isArray(rec.suggestions)
    ? rec.suggestions.filter((c) => c && (c.estimatedSavings > 0 || String(c.id || '').startsWith('vendor-talk-'))) : [];
  // A picked way stays on screen though the plan no longer offers it (owner 12/29 "skip it with undo").
  const ways = withPickedWays(offered, a.wayPicks, event.foodSkip, 3, mf.planned);
  // MN11 (canvas): a way that is a list line is a key you pick (it skips that line; again brings it back); any other opens its own place.
  const isOn = (c) => !!(c.skipId && (event.foodSkip || {})[c.skipId]);
  const picks = ways.filter(isOn);
  const savedBy = picks.reduce((n, c) => n + Math.round(c.estimatedSavings || 0), 0);
  const overBy = Math.max(0, Math.round(mf.expected - mf.planned));
  const wayGo = (c) => { const r = c.route || {}; if (r.vendorId && a.openVendor) return a.openVendor(r.vendorId); return a.openWay(c); };
  const pickWay = (c, i) => (c.skipId ? a.pickWay(c, i) : wayGo(c));
  const anyPick = ways.some((c) => c.skipId);
  const tally = <p className="neu-wq-tally" data-money-tally aria-live="polite">{picks.length ? 'Skipped: −' + formatMoney(savedBy) + (over ? ' · now ' + formatMoney(overBy) + ' over' : mf.notPriced ? '' : ' · back under your budget') : 'Pick what to skip. You’ll see what’s still over.'}</p>;
  // Both layouts' key, the words' wrapper aside.
  const wayKey = (c, i, words) => (
    <li key={c.id}>
      <button type="button" className="neu-wq-way" data-pick-many={c.skipId ? '' : undefined} onClick={() => pickWay(c, i)} data-way={c.id} title={c.label + (c.why ? ' — ' + c.why : '')} aria-pressed={c.skipId ? isOn(c) : undefined}>
        {/* a key that picks wears the light; one that opens a page wears the page's arrow (review 12/29) */}
        {c.skipId ? <i className="neu-wq-wled" aria-hidden="true" /> : null}
        <span className="neu-wq-wt">{words}<small>{c.why}</small></span>
        <b>{c.estimatedSavings > 0 ? '−' + formatMoney(Math.round(c.estimatedSavings)) : ''}</b>
        {c.skipId ? null : chevron}
      </button>
    </li>
  );
  // More step between bands (owner 12/10 6:26 AM: "slightly more variation between colors"): 88% to 14% of the muted ink.
  const tone = (i) => 88 - (bands.length > 1 ? (i * 74) / (bands.length - 1) : 0);
  const owedSub = owed > 0 ? formatMoney(owed) + ' · deposits and balances' : mf.committed > 0 ? 'Nothing owed' : 'Nothing booked yet';
  const tray = (
    <div className="neu-well-views" role="tablist" aria-label="How to see it" data-money-views>
      {[['well', 'The well'], ['lines', 'Line by line']].map(([k, l]) => (
        <button key={k} type="button" role="tab" aria-selected={view === k} className={'neu-wv' + (view === k ? ' on' : '')} onClick={() => setView(k)}>{l}</button>
      ))}
    </div>
  );
  // ON A PLATE the national-price line and the sizing line are ONE caption: two blocks each took the plate's gap, and both plates ran past the fold at 1440x900.
  const caption = (nat) => (!foot && (nat || sized) ? <div data-money-caption>
    {nat ? <p className="neu-vp-fine" data-national>{NATIONAL_NOTE}</p> : null}
    {sized ? <p className="neu-vp-fine" data-money-sized>This budget is sized for {sized} guests.</p> : null}
  </div> : null);
  if (view === 'lines') {
    const lines = (rows || []).filter((r) => Number(r.est) > 0);
    return (<div className="neu-moneywell" data-money-well data-view="lines">
      {tray}
      <ul className="neu-well-lines" data-money-lines>
        {lines.map((r) => (
          <li key={r.label}>
            <button type="button" className="neu-wl-row" onClick={r.go || undefined} disabled={!r.go}>
              <span className="neu-wl-t">{cap(r.label)}{r.sub ? <small>{r.sub}</small> : null}</span>
              <span className="neu-row-end"><b>{formatMoney(Number(r.est) || 0)}</b>{r.go ? chevron : null}</span>
            </button>
          </li>
        ))}
        <li className="neu-wl-total"><span>{expectedLabel(mf, 'What it should cost')}</span><b>{moneyText(mf, 'expected')}</b></li>
      </ul>
      {caption(false)}
    </div>);
  }
  const waysList = (<>
        {anyPick ? <p className="neu-wq-flex" data-pick-all>{PICK_ALL}</p> : null}
        <ul>
          {ways.map((c, i) => wayKey(c, i, <span className="neu-wq-wn">{c.label}</span>))}
        </ul>
        {anyPick ? tally : null}
  </>);
  return (<div className="neu-moneywell" data-money-well data-view="well" data-picked={picked ? '' : undefined}>
    {/* ONE CARD FOR THE PICTURE (owner 12/10 10:15 PM, "layout is not strong"): the switch, the well and the
        three figures live in one raised card; the ways back under and the payment rows follow, each its own block. */}
    <section className="neu-wq-card" data-money-card>
      {tray}
      {/* THE WELL, OPTION Q (owner 12/10 9:41 PM): as wide as the card, the fill meets the walls and sits inside,
          greys deep at the bottom (the biggest line) and lighter as they rise, each layer named inside itself. */}
      {(() => { const wq = (
      <div className="neu-wq" role="img" aria-label={'Your budget ' + moneyText(mf, 'planned') + '; ' + moneyText(mf, 'expected') + ' expected; ' + moneyText(mf, 'spent') + ' ' + MONEY_LABELS.spent + '. ' + [...sorted].reverse().map((b) => b.label + ' ' + formatMoney(b.est)).join(', ')} data-money-wq>
        <div className="neu-wq-in">
          {sorted.map((b, i) => {
            const h = Math.round(heights[i] * 10) / 10;
            // Where the budget line crosses this layer, its name sits on the far side of the line.
            const from = sorted.slice(0, i).reduce((n, x) => n + x.est, 0);
            const at = mf.planned > from && mf.planned < from + b.est ? (mf.planned - from) / b.est : null;
            const low = at !== null && at > 0.45;
            return (
              <Band key={b.label} className={'neu-wq-band' + (low ? ' is-low' : '') + ((sorted.length > 1 ? i / (sorted.length - 1) : 0) < 0.5 ? ' is-deep' : '') + (picked ? (picked === b ? ' is-picked' : ' is-dim') : '')}
                style={{ height: h + '%', '--k': sorted.length > 1 ? i / (sorted.length - 1) : 0 }} onClick={() => toggle(b.label)}>
                {h >= 12 ? <><span>{b.label}</span><b>{formatMoney(b.est)}</b></> : null}
              </Band>
            );
          })}
        </div>
        {/* the lines and the hatch stand on the same 8px-inset floor as the bands (canvas MN7: line at 314 of 360, bands from 8), so a figure reads at one scale */}
        <span className="neu-wq-ov" aria-hidden="true">
          <span className="neu-wq-line" style={{ bottom: pct(mf.planned) + '%' }} />
          {mf.planned > 0 && <span className={'neu-wq-linelbl' + (pct(mf.planned) < 35 ? ' is-above' : '')} data-money-linelbl style={pct(mf.planned) < 35 ? { bottom: pct(mf.planned) + '%' } : { top: (100 - pct(mf.planned)) + '%' }}>your budget {moneyText(mf, 'planned')}</span>}
          {mf.planned > 0 && mf.expected > mf.planned && <span className="neu-wq-past" data-money-past aria-hidden="true" style={{ bottom: pct(mf.planned) + '%', height: Math.max(0, pct(Math.max(total, mf.expected)) - pct(mf.planned)) + '%' }} />}
          {mf.spent > 0 && <span className="neu-wq-spent" style={{ bottom: pct(mf.spent) + '%' }} />}
        </span>
        <span className="neu-wq-shade" aria-hidden="true" />
      </div>
      ); const legend = <NeuWellLegend planned={moneyText(mf, 'planned')} line={wellFillsText(mf, moneyText(mf, 'expected'))} spent={mf.spent > 0 ? moneyText(mf, 'spent') : formatMoney(0)} toPay={phone || mf.notPriced ? null : formatMoney(Math.max(0, mf.expected - mf.spent))}
        bands={sorted.map((b) => ({ label: b.label, amount: formatMoney(b.est) }))} picked={pick} onPick={toggle} />;
      const beside = phone && ways.length > 0;
      return (<>
        <div className="neu-vp-wellrow">{wq}{beside ? <div className="neu-wq-wayscol" data-money-ways data-money-wayscol><p className="neu-wq-flex" data-money-flex>Start with what’s still flexible.</p>{waysList}</div> : legend}</div>
        {beside ? <div className="neu-wq-legbelow">{legend}</div> : null}
      </>); })()}
      {picked ? (
        <div className="neu-wq-stats is-pick" data-money-pick>
          <span className="neu-wq-cell"><small>{picked.label}</small><b>{formatMoney(picked.est)}</b></span>
          <span className="neu-wq-cell"><small>{shareOfText(mf)}</small><b>{Math.round((picked.est / (mf.expected || total || 1)) * 100)}%</b></span>
          {picked.go
            ? <button type="button" className="neu-wq-open" onClick={picked.go}>Open {picked.label.toLowerCase()}{chevron}</button>
            : <ul className="neu-wq-members" data-pick-members>{picked.members.map((m) => (
              <li key={m.label}>{m.go
                ? <button type="button" className="neu-wq-member" data-pick-member onClick={m.go}><span>{cap(m.label)}</span><b>{formatMoney(Number(m.est) || 0)}</b>{chevron}</button>
                : <span className="neu-wq-member" data-pick-member><span>{cap(m.label)}</span><b>{formatMoney(Number(m.est) || 0)}</b></span>}</li>
            ))}</ul>}
        </div>
      ) : null}
    </section>
    {ways.length > 0 && (phone
      ? <div className="neu-wq-ways neu-wq-waysfoot" data-money-waysfoot>
        <button type="button" className="neu-wq-openlist" data-money-openlist onClick={() => (a.trim ? a.trim() : a.budget && a.budget())}><i aria-hidden="true" />Open the list</button>
        {over ? <p className="neu-wq-foot">Hatched: the part past your line.</p> : null}
      </div>
      : <div className="neu-wq-ways" data-money-ways>
        <span className="neu-wq-wh">Find a way back under</span>
        {anyPick ? <p className="neu-wq-flex" data-pick-all>{PICK_ALL}</p> : null}
        <ul>
          {ways.map((c, i) => wayKey(c, i, c.label))}
        </ul>
        {anyPick ? tally : null}
        <button type="button" className="neu-wq-openlist" data-money-openlist onClick={() => (a.trim ? a.trim() : a.budget && a.budget())}><i aria-hidden="true" />Open the list</button>
        {over ? <p className="neu-wq-foot">Hatched: the part past your line.</p> : null}
      </div>)}
    <div className="neu-wellrows" data-money-rows>
      <button className="neu-wellrow" data-row="pay" onClick={a.pay}><i className="neu-wr-dot" aria-hidden="true" /><span className="neu-wr-t">Log a payment<small>What’s spent — a receipt, a deposit</small></span>{chevron}</button>
      <button className={'neu-wellrow' + (owed > 0 ? ' is-owed' : '')} data-row="owed" onClick={a.vendors}><i className="neu-wr-dot" aria-hidden="true" /><span className="neu-wr-t">{tripWord(event, 'owedRow', 'Owed to vendors')}<small>{owedSub}</small></span>{chevron}</button>
    </div>
    {foot ? <p className="neu-wq-note" data-money-footnote>{foot}</p> : null}
    {caption(national && mf.expected > 0)}
    {foot && national && mf.expected > 0 ? <p className="neu-wq-note" data-national>{NATIONAL_NOTE}</p> : null}
  </div>);
}

// ── YOUR MONEY, AS THE DETAIL PLATE ON YOUR PLAN (?neu=1, 1180 and 1440 wide; canvas YP1-D "Money open") ─────────────────────────────────
// The page's own figures and its own well, drawn small: the room left (or over), the well with its legend, the sizing line and the two
// payment rows. Null when no cost is priced yet (there is no well to draw), so the plate falls back to the path's steps. Called as a
// function by the shell (it holds no hooks of its own), so that null reaches the plate as nothing rather than as an empty element.
export function NeuMoneyPlateBody({ event, spend, costRows, a }) {
  const { s } = partPathFor('money', { event, spend, engine: null });
  const mf = moneyFigures({ planned: s.budget, expected: s.expected, committed: s.committed, spent: s.spent, booked: s.booked, notBooked: s.notBooked, leftOut: s.leftOut, listOnly: s.listOnly, mealToPrice: s.mealToPrice });
  const mb = moneyBar(mf);
  if (!(mb && (costRows || []).some((r) => Number(r.est) > 0))) return null;
  const sized = (() => { try { const r = sizingRange(event); return r && (r.spread || r.plannedOverRoster) ? r.label : null; } catch { return null; } })();
  const left = mf.headroom;
  return (
    <div className="neu-vp-cols neu-dp-cols" data-dp-money>
      <div className="neu-vp-col">
        {left == null && !mf.notPriced ? null : (
          <div className="neu-vp-head">{mf.beforeMeal ? null : <span className="neu-vp-head-l">{headroomLabel(mf) + (spend && spend.expectedEstimated > 0 ? ' (est.)' : '')}</span>}
            <b className="neu-vp-fig" data-dp-fig role="heading" aria-level={3}>{mf.beforeMeal ? beforeMealText(mf) : moneyText(mf, 'headroom')}</b></div>
        )}
        <MoneyWell national={!!spend && spend.areaPrices === false} event={event} mf={mf} rows={costRows} owed={s.owed} a={a} sized={s.isSet ? sized : null} />
      </div>
    </div>
  );
}

// ── YOUR MONEY ───────────────────────────────────────────────────────────────
function MoneyPage({ event, spend, costRows, mealGo, engine, a, common, hero, onBack = null }) {
  const layout = useLayout();
  const { s, path } = partPathFor('money', { event, spend, engine });
  const mDone = neuIsOn() && !s.qs.length && pathStatus(path) === 'done' ? moneyDoneCopy({ s, lead: engine && (engine.lead || engine.planNext) }) : null;
  const q = s.qs[0] || null;
  const questionEl = q === 'budget' ? (<>
    <h2 className="gk-q">How much do you want to spend?</h2>
    <div className="partcapture" data-budget-ask>{a.budgetAsk}</div>
  </>) : null;
  // THE ONE BAR MODEL (budget audit classes A, D, E, owner-approved 12/5/2026):
  // the sheet's bar, from moneyFigures. Its room was budget − committed, a left
  // of its own beside a headline of budget − expected, and its lead ("$142 spent
  // · $150 booked, not paid · of $600") added up to nothing on the page.
  const mf = moneyFigures({ planned: s.budget, expected: s.expected, committed: s.committed, spent: s.spent, booked: s.booked, notBooked: s.notBooked, leftOut: s.leftOut, listOnly: s.listOnly, mealToPrice: s.mealToPrice });
  const mb = moneyBar(mf);
  const bar = mb ? [...mb.segments.map((g) => [g.key, g.amount]), ['room', Math.max(0, mf.headroom)]].filter(([, n]) => n > 0) : [];
  // THE GUEST COUNT IT IS SIZED FOR (coordinator ruling 12/2/2026): the old
  // sheet's "· sized for N guests", as a quiet line under the headline figure.
  // The same reader and the same rule (lib sizingRange: a band, or a planned
  // count that outranks a short roster), so Money never states a second size.
  const sized = (() => { try { const r = sizingRange(event); return r && (r.spread || r.plannedOverRoster) ? r.label : null; } catch { return null; } })();
  const neu = neuIsOn();
  const well = (costRows || []).some((r) => Number(r.est) > 0);
  const lead = !q && (<>
    {s.isSet && sized && !(neu && mb && well) && <p className="fine" data-money-sized>This budget is sized for {sized} guests.</p>}
    {neu && mb && well && <MoneyWell national={!!spend && spend.areaPrices === false} event={event} mf={mf} rows={costRows} owed={s.owed} a={a} foot={(sized ? 'Sized for ' + sized + ' guests. ' : '') + 'Every band is an estimate until something is booked.'} />}
    {mb && bar.length > 0 && !(neu && well) && <div className="hbar partbar" data-money-bar role="img" aria-label={mb.key}>
      {(() => { const w = sliceExtents(bar.map(([, n]) => n), mb.scale, 1); return bar.map(([k], i) => <i key={k} className={k} style={{ flex: w[i] }} />); })()}
    </div>}
    <p className="fine" data-part-lead>
      {mf.expected > 0 ? <><b>{moneyText(mf, 'expected')}</b> {expectedPhrase(mf)}{s.isSet ? <> against your <b>{moneyText(mf, 'planned')}</b> budget</> : null}. </> : (s.isSet && !neu ? <>Your budget is <b>{moneyText(mf, 'planned')}</b>; nothing is priced yet. </> : null)}{!neu && mf.expected > 0 && spend && spend.areaPrices === false && <span data-national>{NATIONAL_NOTE} </span>}<button className="link" data-how onClick={a.budget}>How we got this</button>
    </p>
  </>);
  const disagree = ((spend && spend.moneyDiscrepancies) || []).length > 0;
  const sponsors = (() => { try { return sponsorsOf(event).length > 0 || SPONSOR_TYPES.includes(event.type); } catch { return false; } })();
  // PAST 600PX (canvas MN-D, MN-IL): the well and what it is made of on the left, Expected costs on the right, the path under them.
  const wide = neu && layout !== 'phone' && !q && !mDone && !!mb && well;
  const engineEl = <EngineBlock engine={engine} path={path} />;
  const disagreeEl = disagree && <p className="fine warn" data-money-disagree>Your payment records disagree. <button className="link" onClick={a.vendors}>Review vendor payments</button></p>;
  // The meal at a restaurant she has not priced: a row with no amount (words approved 1/2/2027).
  const meal = (spend && spend.mealToPrice) || null;
  const anyCost = (costRows || []).length > 0 || !!meal;
  const costsEl = neu && anyCost && (<>{wide
    ? <div className="neu-vp-chead"><h2 className="psh">Expected costs</h2><p className="neu-vp-sub" data-vp-sub>{costsSubline(mf)}</p></div>
    : <h2 className="psh">Expected costs</h2>}
      <div className="neu-costcard" data-part-rows="costs">
        {costRows.map((r, i) => {
          const est = costRowIsEstimate(r);
          return (<button key={'cost-' + i} className={'neu-costrow' + (est ? ' is-est' : '')} data-row={'cost-' + i} onClick={r.go || a.budget}>
            <span className="neu-cr-t">{cap(r.label)}<small>{est ? <><i className="neu-cr-led" aria-hidden="true" />{unpricedRowWords(r, formatMoney) || (r.fromList ? 'estimate · from your shopping list' : 'estimate')}</> : paidRowWords(r) || (r.fromList ? 'From your shopping list' : SOURCE[r.source] || '')}</small></span>
            <span className="neu-row-end"><span className="neu-cr-v">{formatMoney(r.est)}</span>{chevron}</span>
          </button>);
        })}
        {meal && <button className="neu-costrow" data-row="meal" onClick={mealGo}><span className="neu-cr-t">{meal.title}<small>{meal.sub}</small></span><span className="neu-row-end">{chevron}</span></button>}
      </div>
      {mf.expected > 0 && <div className="neu-costtotal" data-money-total><span>{expectedLabel(mf, 'What it should cost')}</span><b>{moneyText(mf, 'expected')}</b></div>}
      {mf.expected > 0 && spend && spend.areaPrices === false && <p className="neu-niceline" data-national>{NATIONAL_NOTE}</p>}
      {spend && spend.optionalLines > 0 && spend.optionalHigh > 0 && <p className="neu-niceline" data-money-nice>Nice-to-haves, not in this total: {formatMoney(spend.optionalLow)}–{formatMoney(spend.optionalHigh)} for {spend.optionalLines} {spend.optionalLines === 1 ? 'line' : 'lines'}.</p>}
      {tippable(event).filter((v) => tipKind(v) === 'restaurant').map((v) => <NeuTip key={v.id} v={v} event={event} write={a.writeVendor} />)}
      <NeuNotInTotal spend={spend} event={event} go={{ budget: a.budget, food: a.list || a.budget, hiring: a.vendors, section: a.moneySection }} /></>);
  const sponsorsEl = sponsors && <PartRows data="sponsors" rows={[{ key: 'sponsors', label: 'Sponsors', go: a.sponsors }]} />;
  const after = (<>
    {engineEl}
    {disagreeEl}
    {costsEl}
    {!neu && anyCost && <><h2 className="psh">Expected costs</h2>
      <PartRows data="costs" rows={(costRows || []).map((r, i) => ({ key: 'cost-' + i, label: cap(r.label), sub: unpricedRowWords(r, formatMoney) || paidRowWords(r) || (r.fromList ? 'From your shopping list' : SOURCE[r.source] || ''), val: formatMoney(r.est, { estimate: costRowIsEstimate(r) }) + (costRowIsEstimate(r) ? ' est.' : ''), go: r.go || a.budget })).concat(meal ? [{ key: 'meal', label: meal.title, sub: meal.sub, go: mealGo }] : [])} /></>}
    {sponsorsEl}
  </>);
  const tap = { budget: a.budget, cost: a.budget, spent: a.pay, owed: a.vendors };
  // The page's one lit key, on a wide screen, lives IN the left plate (the kit floats it above the content, in the pane's bar).
  const goMap = { budget: a.budget, recover: a.budget, pay: a.pay, vendors: a.vendors, ...engineGo(engine) };
  const plateAct = wide && !questionEl && path.action && goMap[path.action.kind] ? { label: path.action.label, kind: path.action.kind, go: goMap[path.action.kind] } : null;
  const wideAfter = wide ? (
    <div className="neu-vp-cols" data-vp="money">
      <div className="neu-vp-col neu-vp-a">
        {hero ? <div className="neu-vp-head" data-part-hero data-head-count={mf.notPriced && mf.headroom == null ? '' : undefined}><span className="neu-vp-head-l">{hero.label}</span><b className={'neu-vp-fig' + (hero.tone === 'warn' ? ' is-warn' : '')} role="heading" aria-level={2}>{hero.figure}</b>{hero.note ? <span className="neu-vp-head-l">{hero.note}</span> : null}</div> : null}
        {plateAct ? <button type="button" className="neu-af-cta neu-am-act" data-part-action={plateAct.kind} onClick={plateAct.go}><i className="neu-light is-now" aria-hidden="true" />{plateAct.label}</button> : null}
        <MoneyWell national={!!spend && spend.areaPrices === false} event={event} mf={mf} rows={costRows} owed={s.owed} a={a} sized={s.isSet ? sized : null} />
        <p className="neu-vp-fine" data-part-lead>
          {mf.expected > 0 ? <><b>{moneyText(mf, 'expected')}</b> {expectedPhrase(mf)}{s.isSet ? <> against your <b>{moneyText(mf, 'planned')}</b> budget</> : null}. </> : null}<button className="link" data-how onClick={a.budget}>How we got this</button>
        </p>
      </div>
      <div className="neu-vp-col neu-vp-b">
        {engineEl}
        {disagreeEl}
        {costsEl}
        {sponsorsEl}
        <NeuStartToFinish steps={path.steps} tap={tap} heading="Your money, start to finish" />
      </div>
    </div>
  ) : null;
  return (
    <PartPage {...common} pathAside={wide ? false : common.pathAside} part="money" sub="" question={q} questionEl={questionEl} hero={wide ? null : hero}
      lead={wide ? null : mDone ? <DoneCard copy={mDone} part="money" onBack={onBack} /> : lead} heading="Your money, start to finish" path={path}
      hidePath={wide}
      tap={tap}
      go={goMap} actionOff={!!plateAct}
      after={wide ? wideAfter : after} moreTitle={PART_TITLE.money}
      more={[[
        // canvas MN10: the budget and the expected costs are doors of their own (both open the one-page sheet, where they live)
        ...(neu ? [{ key: 'budget', label: 'Your budget', sub: sized ? 'change it — sized for ' + sized : 'change it', go: a.budget }] : []),
        { key: 'pay', label: 'Log a payment', sub: neu ? 'a receipt, a deposit' : undefined, go: a.pay },
        { key: 'vendors', label: 'Review vendor payments', sub: neu ? 'deposits and balances' : undefined, go: a.vendors },
        { key: 'split', label: 'Split the costs', sub: neu ? 'who paid, who owes' : undefined, go: a.split },
        ...(neu ? [{ key: 'expected', label: 'Expected costs', sub: 'line by line, with sources', go: a.budget }] : []),
        { key: 'everything', label: 'Everything on one page', go: a.budget },
      ]]} />
  );
}

/**
 * @param {object} p
 * @param {object} p.event     the plan
 * @param {string} p.page      'food' | 'venue' | 'money' | 'vendors' | 'calls'
 * @param {string} p.backTo    where Back goes
 * @param {Function} p.onBack  back one page (closeSheet)
 * @param {Function} p.save    a shared edit ({ patch, msg }) → patchEvent
 * @param {object} p.status    the shell's saved line ({ msg, ok, action, onAction })
 * @param {object} p.actions   the shell's own sheets and closures for each step
 */
export default function PartsKitV2({ event, page, tapRef = null, backTo, onBack, save, status = null, foodPlan, noKitchen, capacity, shop, spend, costRows, mealGo, calls = null, heroes = null, foodReading = null, engine = null, beside = false, under = false, auto = false, dinnerIds = null, risks = null, cardOwnsAction = false, actions }) {
  const layout = useLayout();
  const box = useKitBox();
  const [wide1440, setWide1440] = useState(() => { try { return window.matchMedia('(min-width: 1440px)').matches; } catch { return false; } });
  useEffect(() => {
    let mq; try { mq = window.matchMedia('(min-width: 1440px)'); } catch { return undefined; }
    const on = () => setWide1440(mq.matches);
    on();
    mq.addEventListener ? mq.addEventListener('change', on) : mq.addListener(on);
    return () => (mq.removeEventListener ? mq.removeEventListener('change', on) : mq.removeListener(on));
  }, []);
  // THREE COLUMNS (owner, 11/30/2026): beside an open card the page is the list
  // column, and the card (the shell's old sheet) starts where it ends. The page
  // publishes its right edge, in the frame's own coordinates, so the two meet
  // exactly whatever the sidebar's width.
  const ref = useRef(null);
  // THE PAGE RISES FROM THE ROW THAT OPENED IT (coordinator ruling 12/2/2026):
  // the same entrance as the sheet it replaces: `sheetrise`, the same tokens
  // and origin rule as the shell's sheet effect (HostShellV2, "MEASURED WITH
  // THE ANIMATION OFF"), with no new curve. Reduced motion is the global kill
  // (styles.css, prefers-reduced-motion: every animation none), and the
  // resting state is transform none, opacity 1. A page under a card is not
  // arriving, so it does not rise.
  // The frame inset (useKitBox) lands a beat after the page mounts, so within
  // the arrival the origin is measured again against where the page settles;
  // a later resize is not an arrival and does not replay it.
  const arrivalRef = useRef({ page: null, t: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    // A page under a card is not arriving: it is marked risen, so the card
    // closing does not play the entrance either.
    if (under) { el.setAttribute('data-risen', ''); return; }
    const now = Date.now();
    if (arrivalRef.current.page !== page) arrivalRef.current = { page, t: now };
    else if (el.hasAttribute('data-risen') || now - arrivalRef.current.t > 600) return;
    el.removeAttribute('data-risen');
    // The arrival is ONE vertical rise: the kit's own page-to-page push waits it out (src/neu-nav.css).
    el.setAttribute('data-arrival', ''); window.setTimeout(() => { try { el.removeAttribute('data-arrival'); } catch { /* gone */ } }, 700);
    const tap = tapRef && tapRef.current;
    // With the rail up the page is a pane, not a layer rising from the row (src/deskArrival.js): no origin, and the duration is the token's.
    const rail = onRail(el);
    let fromY = rail ? 0 : 24;
    el.style.animation = 'none';
    void el.offsetHeight;
    if (!rail && tap && Date.now() - tap.t < 1200) {
      const r = el.getBoundingClientRect();
      fromY = Math.max(0, Math.min(320, Math.round(tap.y - r.top)));
    }
    el.style.setProperty('--from-y', fromY + 'px');
    if (rail) el.style.removeProperty('--sheet-ms');
    else el.style.setProperty('--sheet-ms', Math.round(Math.max(240, Math.min(260, fromY / 0.7))) + 'ms');
    el.style.animation = '';
  }, [page, box, under]); // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    const wrap = document.querySelector('.stagewrap');
    if (!beside || !wrap || !ref.current) return undefined;
    const put = () => {
      const w = wrap.getBoundingClientRect();
      wrap.style.setProperty('--parts-beside-x', Math.round(ref.current.getBoundingClientRect().right - w.left - wrap.clientLeft) + 'px');
    };
    put();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(put) : null;
    if (ro) ro.observe(ref.current);
    window.addEventListener('resize', put);
    return () => { if (ro) ro.disconnect(); window.removeEventListener('resize', put); wrap.style.removeProperty('--parts-beside-x'); };
  }, [beside]);
  const risen = (e) => { if (e.target === e.currentTarget && e.animationName === 'sheetrise') e.currentTarget.setAttribute('data-risen', ''); };
  const a = actions || {};
  // ONE BACK LINK (owner 12/10, HR workflow): a part page with views inside it (People you're hiring: roles, one vendor,
  // suggestions) hands the shell's own navbar Back a label and a step, instead of drawing a second Back of its own.
  const [inner, setInner] = useState(null);
  useEffect(() => { setInner(null); }, [page]);
  // A MODAL PAGE TAKES THE KEYBOARD IN AND GIVES IT BACK (reviewer 12/12: aria-modal, but focus stayed on the row behind it). Once, on arrival,
  // and only when the page is modal (not docked beside a card, not under one): focus goes to the page itself; on close it returns to what opened it.
  useEffect(() => {
    const el = ref.current, opener = document.activeElement;
    if (!el || beside || under) return undefined;
    if (!el.contains(opener)) el.focus({ preventScroll: true });
    return () => { if (opener && opener !== document.body && document.contains(opener) && typeof opener.focus === 'function') opener.focus({ preventScroll: true }); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const line = status ? (
    <p className={status.ok ? 'done' : 'fine'} role="status" aria-live="polite" data-done>
      {status.msg}{status.action && <> <button className="link" onClick={status.onAction}>{status.action}</button></>}{status.dismiss && <> <button className="link" onClick={status.dismiss}>Got it</button></>}
    </p>
  ) : null;
  const nav = (acts, kicker) => (<>
    <div className="navbar"><button className="backbtn" data-part-back onClick={inner ? inner.go : onBack} aria-label={'Back to ' + (inner ? inner.label : backTo)}>{back}{inner ? inner.label : backTo}</button></div>
    {kicker || null}
    <div className="ltrow"><h1 className="lt">{pageTitle(page, event)}</h1>{acts}</div>
  </>);
  // From 1440 a one-column page (Food, Venue, Money, and group B's Date & time,
  // Space and Who sits where) shows its path as its own
  // column (PartPage pathAside); People you're hiring and Calls to make have
  // their card column there instead.
  // A docked step card owns the step's action (live check of #393): the page shows none.
  // TWO PLATES (?neu=1, canvas BX-calls / BX-checklist): from 1024 with no card docked beside the page, Calls and Your checklist draw
  // two plates across the whole frame instead of a list with an old sheet beside it, so the lead item is not opened beside (auto).
  const wideBx = useBx();
  const pair = neuIsOn() && wideBx && !beside && !under && ['calls', 'checklist'].includes(page);
  const common = { pair, nav, status: line, actionOff: !!(beside && cardOwnsAction), pathAside: wide1440 && layout !== 'phone' && !beside && !under && ['food', 'venue', 'money', 'date', 'space', 'seating', 'meaning'].includes(page) };
  const body = (
    <div className="gk-app pushed" key={page}>
      {page === 'food' && <FoodPage key={event.id} event={event} save={save} foodPlan={foodPlan} noKitchen={noKitchen} capacity={capacity} shop={shop} engine={engine} a={a} common={common} hero={heroes && heroes.food} foodReading={foodReading} onBack={onBack} />}
      {page === 'venue' && <VenuePage key={event.id} event={event} save={save} engine={engine} a={a} common={common} onBack={onBack} risks={risks} />}
      {page === 'money' && <MoneyPage key={event.id} event={event} spend={spend} costRows={costRows} mealGo={mealGo} engine={engine} a={a} common={common} hero={heroes && heroes.money} onBack={onBack} />}
      {page === 'vendors' && neuIsOn() && isTripType(event) && <TripBookings key={event.id} event={event} a={a} common={common} save={save} />}
      {page === 'vendors' && !(neuIsOn() && isTripType(event)) && <VendorsPartPage key={event.id} event={event} engine={engine} a={a} common={common} auto={auto} onBack={onBack} setInnerBack={setInner} />}
      {page === 'date' && <DatePartPage key={event.id} event={event} engine={engine} a={a} common={common} onBack={onBack} />}
      {page === 'space' && <SpacePartPage key={event.id} event={event} capacity={capacity} engine={engine} a={a} common={common} onBack={onBack} save={save} />}
      {page === 'helpers' && <HelpersPartPage key={event.id} event={event} engine={engine} a={a} common={common} />}
      {page === 'seating' && <SeatingPartPage key={event.id} event={event} engine={engine} a={a} common={common} onBack={onBack} save={save} />}
      {page === 'checklist' && <ChecklistPartPage key={event.id} event={event} dinnerIds={dinnerIds} a={a} common={common} auto={auto && !pair} split={!!((auto && !pair) || beside)} />}
      {page === 'meaning' && <MeaningPartPage key={event.id} event={event} a={a} common={common} save={save} />}
      {page === 'risks' && <RisksPartPage key={event.id} risks={risks} a={a} common={common} auto={auto} split={!!(auto || beside)} />}
      {page === 'calls' && <CallsPartPage key={event.id} event={event} board={calls && calls.board} ordered={calls && calls.ordered} ndFor={calls && calls.ndFor} engine={engine} a={a} common={common} auto={auto && !pair} />}
    </div>
  );
  return (
    <div ref={ref} className="gk gk-v2 gk-part" data-parts-kit={page} data-beside={beside ? '' : undefined} data-inner={inner ? '' : undefined} data-pair={pair ? '' : undefined}
      // THE RISE PLAYS ONCE PER ARRIVAL (final re-measure, 12/3/2026): when it
      // ends, or a card opens over it, the page is risen, and a card closing
      // over it later is not an arrival (eachPartHasItsPage, holds still).
      onAnimationEnd={risen}
      // Under a card opened over it: there, but out of reach until the card closes.
      data-under={under ? '' : undefined} inert={under ? true : undefined} aria-hidden={under ? 'true' : undefined}
      role="dialog" aria-modal={beside || under ? 'false' : 'true'} aria-label={pageTitle(page, event)} tabIndex={-1} data-neu-ax-focus
      style={beside ? { ...(box || {}), right: 'auto', width: 'var(--parts-list-w)' } : (box || undefined)}>
      {layout === 'phone' ? body : <div className={'tablet compact'} data-layout={layout}>{body}</div>}
    </div>
  );
}

