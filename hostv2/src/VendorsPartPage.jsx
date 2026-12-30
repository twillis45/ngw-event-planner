// ─── PEOPLE YOU'RE HIRING, AS A PART PAGE (Wave 2 group A; spec frozen
// 11/30/2026, §3 A1) ──────────────────────────────────────────────────────────
// Behind ?parts=new. Who you need → booked → deposits paid → insurance → they
// have the details → confirmed for the day (lib/partPaths VENDORS_PART), with
// one button for the lit step, naming the vendor it is about. The engine leads
// when its next action is about a vendor (engineStepFor 'vendors').
//
// The vendor cards stay exactly as they are this wave (spec decision 4): every
// row and every step opens the old sheet on that vendor ("one tap down",
// `legacy`), whose Back returns here. test/partFeatureMap.json maps each of the
// sheet's features to where the page reaches it.
import { useEffect, useState } from 'react';
import PartPage, { PartRows, EngineBlock } from '@app/guestsKit/PartPage.jsx';
import { VENDORS_PART, vendorsPathState } from '@app/lib/partPaths';
import { vendorDepositOwed, isVendorNamed } from '@app/lib/workstreams';
import { vendorsEmptyHeadline } from '@app/lib/sectionHeadlines';
import { raiseCounts } from '@app/lib/surfaceRegistry';
import { engineGo } from './partsEngine.js';
import { partPathFor, pathStatus } from './partPathFor.js';
import DoneCard, { neuIsOn } from './DoneCard.jsx';
import { hiringDoneCopy } from './partDone.js';
import { HiringStrip, HiringRoles, HiringFocus, HiringSuggest, NeuPasteReply, orWords } from './NeuHiring.jsx';

export const VENDORS_TITLE = 'People you’re hiring';
// "A, B and C" — the roles as the playbook names them.
const listed = (xs) => (xs.length < 2 ? xs.join('') : xs.slice(0, -1).join(', ') + ' and ' + xs[xs.length - 1]);

export default function VendorsPartPage({ event, engine, a, common, auto = false, onBack = null, setInnerBack = null }) {
  // The page's path, from the one builder the sidebar's status reads (partPathFor).
  const { s, path } = partPathFor('vendors', { event, engine });
  // Everyone she needs: her list plus the key roles with no one on it yet.
  const need = s.total + s.toBook.length;
  // THE DEPTH LOOK'S THREE VIEWS (owner 12/10, HR workflow; canvas HR1 roles, HR2–HR4 the one vendor the lit step is about,
  // HR11 the suggestions). The page opens on the focus card when the lit step is about a vendor, else on the roles.
  const neu = neuIsOn();
  const litStep = (path.steps.find((st) => st.state === 'now') || {}).k;
  const litAct = litStep && litStep !== 'who' ? VENDORS_PART.action(s, litStep) : null;
  const [pasteId, setPasteId] = useState(null); // HR10: the vendor whose paste sheet is open
  const [neuView, setNeuView] = useState(() => (litAct && litAct.id ? 'focus' : 'roles'));
  // THE ENGINE'S ACT, IN THIS PAGE'S WORDS (live check of #381: "Open vendors →
  // Fired Up BBQ"): the button names the vendor, worded in partPathFor.
  // Each step's own target: the vendor that step is about, on their card.
  const target = (k) => {
    const act = VENDORS_PART.action(s, k);
    if (!act || !act.id) return a.vendors;
    return () => a.openVendor(act.id, act.section);
  };
  // THE LEAD ITEM (owner, 11/30/2026: "Open the lead item"): from 1194 beside
  // the sidebar, with nothing open beside the list, the third column shows the
  // vendor the lit step is about (`auto`, HostShellV2). No such vendor, no card.
  const lit = (path.steps.find((st) => st.state === 'now') || {}).k;
  const leadAct = lit ? VENDORS_PART.action(s, lit) : null;
  const leadId = leadAct && leadAct.id ? leadAct.id : null;
  useEffect(() => {
    // At its header: the lead is shown, not a section asked for (live check of #381).
    if (auto && leadId) a.openVendor(leadId, null, { lead: true });
  }, [auto, leadId]); // eslint-disable-line react-hooks/exhaustive-deps
  const keys = VENDORS_PART.steps.map((st) => st.k);
  const tap = Object.fromEntries(keys.map((k) => [k, target(k)]));
  const go = { ...tap, ...engineGo(engine) };
  const all = Array.isArray(event.vendors) ? event.vendors.filter(Boolean) : [];
  const hired = all.filter((v) => !v.isInformal);
  const helping = all.filter((v) => v.isInformal);
  // The sheet's own host words for a status ("Locked in", "Agreed"), never the stored value.
  const said = (st) => (st ? (a.statusLabel ? a.statusLabel(st) : st) : 'No status yet');
  const row = (v) => ({
    key: 'vendor-' + v.id,
    label: String(v.name || v.category || 'Unnamed').trim(),
    sub: [v.category && v.name ? v.category : '', !v.isInformal && vendorDepositOwed(v) ? said(v.status) : ''].filter(Boolean).join(' · '),
    // Amber is for what needs her (UX_12): a deposit owed, not the status.
    val: v.isInformal ? 'Helping out' : vendorDepositOwed(v) ? 'Deposit owed' : said(v.status),
    warn: !v.isInformal && vendorDepositOwed(v),
    // ITS LIGHT (owner 12/10 5:54 AM: "sweep for where dots and status indicators [are missing]"): locked in or
    // the deposit paid is done (green); agreed is moving (blue); a price or still deciding is open (no light).
    tone: v.isInformal ? '' : ['Confirmed', 'Booked', 'Paid', 'Deposit Paid'].includes(v.status) ? 'ok' : v.status === 'Contracted' ? 'next' : '',
    go: () => a.openVendor(v.id, null),
  });
  // CONFLICTS BETWEEN VENDORS (coordinator ruling, 12/2/2026): one row, only
  // when there are any ("2 conflicts", never "0 conflicts"), counted from the
  // board's own ledger (surfaceRegistry 'vendor-conflicts') so the page and the
  // board can't disagree. It opens the cards, where each conflict is spelled out.
  const conflicts = (() => { try { return raiseCounts(event)['vendor-conflicts'] || 0; } catch { return 0; } })();
  const after = (<>
    <EngineBlock engine={engine} path={path} />
    {conflicts > 0 && <PartRows data="conflicts" rows={[{ key: 'conflicts', label: 'Between your vendors', val: conflicts + (conflicts === 1 ? ' conflict' : ' conflicts'), warn: true, go: a.vendors }]} />}
    {hired.length > 0 && <PartRows data="vendors" rows={hired.map(row)} />}
    {helping.length > 0 && <><h2 className="psh">Helping, not hired</h2><PartRows data="helping" rows={helping.map(row)} /></>}
    <PartRows data="suggest" rows={[{ key: 'suggest', label: 'People this kind of event usually needs', go: a.vendorsSuggest || a.vendors }]} />
  </>);
  // HIRING HANDS OVER (?neu=1; canvas HO3; partDone.hiringDoneCopy): every step
  // done, the page names who is locked in and hands over to the plan's next step.
  const hDone = neuIsOn() && hired.length > 0 && pathStatus(path) === 'done'
    ? hiringDoneCopy({ hired, said, owed: s.owed.length, lead: engine && (engine.lead || engine.planNext) }) : null;
  // ── THE DEPTH LOOK'S BODY (canvas HR1–HR4, HR11) ──
  const neuBody = (() => {
    if (!neu) return null;
    const plan = a.vendorPlan && a.vendorPlan.relevant ? a.vendorPlan.categories : [];
    const diy = a.vendorDiy || {};
    const typeWord = String(event.type || 'event').toLowerCase();
    const byId = (id) => all.find((v) => v && v.id === id);
    // Who is on each role, and whether that is a hire: partPaths' roleCover, the one reader for the count, the rows and the suggestions.
    const onIt = new Map(((s.roleCover && s.roleCover.rows) || []).map((r) => [r.category, r]));
    const roleRows = plan.map((c) => {
      const role = onIt.get(c.category) || {};
      const slot = role.vendorId ? byId(role.vendorId) : null;
      const v = role.named ? slot : null; // a slot with no name reads as an open role
      const isDiy = !!role.diy;
      const alt = orWords(c.altToDIY);
      return {
        category: c.category, booked: !!role.hired, named: !!v, vendorId: slot ? slot.id : null, diy: isDiy,
        // A booked role names its vendor and where it stands; a DIY role says the alternative it chose.
        sub: v ? [String(v.name || '').trim(), said(v.status)].filter(Boolean).join(' · ')
          : isDiy ? (c.altToDIY ? c.altToDIY : 'You’re doing it yourself')
          : c.checkFirst ? c.checkFirst : alt ? 'or ' + alt : (c.estimateCopy || ''),
        tone: v ? (['Confirmed', 'Booked', 'Paid', 'Deposit Paid'].includes(v.status) ? 'ok' : v.status === 'Contracted' ? 'next' : '') : isDiy ? 'ok' : '',
      };
    });
    const onRole = new Set(roleRows.map((r) => r.vendorId).filter(Boolean));
    const extras = hired.filter((v) => !onRole.has(v.id)).map((v) => { const r = row(v); return { id: v.id, label: r.label, sub: [r.sub, r.val].filter(Boolean).join(' · '), tone: r.tone }; });
    // HR11: a filled role (someone on it, or DIY) has no Add: a green light and the plain line; open roles come first.
    const suggestRows = plan.map((c) => {
      const role = onIt.get(c.category) || {};
      const who = role.named ? String((byId(role.vendorId) || {}).name || '').trim() : '';
      const filled = !!role.hired || !!role.diy;
      return { category: c.category, filled, line: role.hired ? who + ' is on it' : who ? 'You’re considering ' + who : role.diy ? 'You’re doing it yourself' : c.checkFirst ? c.checkFirst : c.altToDIY ? 'Or ' + orWords(c.altToDIY) : (c.estimateCopy || '') };
    }).map((r, i) => ({ ...r, i })).sort((x, y) => (x.filled - y.filled) || (x.i - y.i));
    // The card the lit step is about; a details send in progress keeps its vendor up after the step turns done.
    let target = null;
    const pinned = a.briefVendorId ? byId(a.briefVendorId) : null;
    if (pinned && !pinned.isInformal) target = { v: pinned, step: 'details' };
    else if (litAct && litAct.id && byId(litAct.id)) target = { v: byId(litAct.id), step: litStep };
    // The engine's own ask about a vendor, when the step has no vendor of its own (the balance, under Deposits paid).
    else if (litStep && litStep !== 'who' && engine && engine.lead && byId(engine.lead.vendorId) && !byId(engine.lead.vendorId).isInformal) target = { v: byId(engine.lead.vendorId), step: litStep };
    else if (!litStep && hired.length) target = { v: hired[0], step: 'done' };
    const view = neuView === 'focus' && !target ? 'roles' : neuView;
    const toRoles = () => setNeuView('roles');
    // A DIY role is covered, and the strip says so in plain words (owner 12/10, HR workflow; HR1). s.diyRoles is partPaths' own list.
    // ONE COUNT (coordinator 12/10): roles covered of roles needed, hired + DIY, from partPaths' roleCover; the hero and the strip both read it.
    const cover = s.roleCover && s.roleCover.roles > 0 ? s.roleCover : null;
    const strip = <HiringStrip path={path} cover={cover} onOpen={view === 'roles' && target ? () => setNeuView('focus') : null} />;
    if (view === 'suggest') return { view, strip: null, hero: null, after: <HiringSuggest rows={suggestRows} type={typeWord} a={a} onBack={toRoles} /> };
    if (view === 'focus') return { view, strip: null, hero: null, after: <HiringFocus event={event} onPaste={setPasteId} strip={strip} owed={vendorDepositOwed(target.v)} v={target.v} step={target.step} row={row} a={a} said={said} onBack={toRoles} /> };
    return {
      view, strip,
      hero: cover
        ? { label: [cover.hired ? cover.hired + ' hired' : '', cover.diy ? cover.diy + ' you’re doing' : '', cover.considering ? cover.considering + ' you’re considering' : ''].filter(Boolean).join(' · ') || VENDORS_TITLE, figure: cover.covered + ' of ' + cover.roles + ' covered' }
        : { label: VENDORS_TITLE, figure: s.bookedList.length ? s.bookedList.length + ' hired' : hired.some(isVendorNamed) ? hired.filter(isVendorNamed).length + ' you’re considering' : vendorsEmptyHeadline().figure },
      after: <HiringRoles rows={roleRows} extras={extras} helping={helping.map((v) => ({ id: v.id, name: v.name, category: v.category }))} said={said} a={a} conflicts={conflicts} onSuggest={() => setNeuView('suggest')} />,
    };
  })();
  // ONE BACK LINK (owner 12/10, HR workflow): inside the suggestions or one vendor's card, the shell's own navbar Back
  // (PartsKitV2) reads "People you’re hiring" and returns to the roles; on the roles it is the shell's own "Your plan".
  const innerView = neu && neuBody ? neuBody.view : 'roles';
  useEffect(() => {
    if (!setInnerBack) return undefined;
    setInnerBack(innerView === 'roles' ? null : { label: VENDORS_TITLE, go: () => setNeuView('roles') });
    return () => setInnerBack(null);
  }, [innerView]); // eslint-disable-line react-hooks/exhaustive-deps
  const pasteFor = neu && pasteId ? all.find((v) => v && v.id === pasteId) : null;
  return (<>
    <PartPage {...common} part="vendors" sub="Bookings, deposits, day-of arrival" question={null}
      // The old sheet's own guide sentence (HostShellV2, the vendors hero), one per state.
      // The key roles the engine says are still open come first, named, so the
      // sentence never says "all booked" over its "not booked yet" (one source:
      // vendorsPathState's toBook, from the engine's own vendor-unbooked list).
      guide={hDone ? <DoneCard copy={hDone} part="vendors" onBack={onBack} /> : s.toBook.length ? 'Still to book: ' + listed(s.toBook) + '.'
        : s.booked < s.total ? (s.total - s.booked) + ' not booked yet — their rows below say which.'
        : s.booked - s.confirmed > 0 ? 'All booked — ' + (s.booked - s.confirmed) + ' still to confirm before the day.'
        : s.owed.length ? 'All locked in — ' + (s.owed.length === 1 ? 'one deposit' : s.owed.length + ' deposits') + ' still to pay.'
        : s.total ? 'Everyone’s locked in.'
        // No one yet: no sentence. "No vendors on this event yet." only repeated
        // the figure "No one hired yet" (owner's iPad review, 12/4/2026).
        : null}
      // Nothing yet: the sheet's own figure, from its one source (lib/sectionHeadlines),
      // with no eyebrow over it (owner's iPad review, 12/4/2026: "Who you’ve hired /
      // No one hired yet / No vendors on this event yet." said one thing three times).
      hero={need ? { label: 'Booked so far', figure: s.booked + ' of ' + need } : { figure: vendorsEmptyHeadline().figure }}
      heading="Who you’re hiring, start to finish" path={path}
      tap={tap} go={go} after={after} moreTitle={VENDORS_TITLE}
      // THE DEPTH LOOK (owner 12/10, HR workflow; canvas HR1–HR4, HR11): the strip, the page's own view in place of the
      // headline and rows, no folded path and no bottom button (the card holds the step's action). Spread last so it wins;
      // the classic look is every prop above, unchanged. The shell's saved line (with its Undo) stays above the strip.
      {...(neu && neuBody ? {
        sub: null, status: <>{common && common.status}{neuBody.strip}</>, hideEmptyPath: true, actionOff: true,
        guide: neuBody.view === 'roles' && hDone ? <DoneCard copy={hDone} part="vendors" onBack={onBack} /> : null,
        hero: neuBody.hero, after: neuBody.after, path: { steps: [], current: null, action: null },
      } : {})}
      more={[[
        { key: 'everyone', label: 'Everyone, card by card', sub: 'Status, contact, the day, money and paperwork', go: a.vendors },
        { key: 'market', label: 'Which market you’re in', sub: 'Sets the price ranges', go: a.vendors },
        { key: 'suggest', label: 'People this kind of event usually needs', go: neu ? () => setNeuView('suggest') : (a.vendorsSuggest || a.vendors) },
        { key: 'csv', label: 'Download the vendor list as a spreadsheet', go: a.exportCsv },
      ]]} />
    {pasteFor && <NeuPasteReply v={pasteFor} a={a} onClose={() => setPasteId(null)} />}
  </>);
}
