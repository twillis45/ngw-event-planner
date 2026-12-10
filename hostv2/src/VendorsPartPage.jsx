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
import { useEffect } from 'react';
import PartPage, { PartRows, EngineBlock } from '@app/guestsKit/PartPage.jsx';
import { VENDORS_PART, vendorsPathState } from '@app/lib/partPaths';
import { vendorDepositOwed } from '@app/lib/workstreams';
import { vendorsEmptyHeadline } from '@app/lib/sectionHeadlines';
import { raiseCounts } from '@app/lib/surfaceRegistry';
import { engineGo } from './partsEngine.js';
import { partPathFor, pathStatus } from './partPathFor.js';
import DoneCard, { neuIsOn } from './DoneCard.jsx';
import { hiringDoneCopy } from './partDone.js';

export const VENDORS_TITLE = 'People you’re hiring';
// "A, B and C" — the roles as the playbook names them.
const listed = (xs) => (xs.length < 2 ? xs.join('') : xs.slice(0, -1).join(', ') + ' and ' + xs[xs.length - 1]);

export default function VendorsPartPage({ event, engine, a, common, auto = false, onBack = null }) {
  // The page's path, from the one builder the sidebar's status reads (partPathFor).
  const { s, path } = partPathFor('vendors', { event, engine });
  // Everyone she needs: her list plus the key roles with no one on it yet.
  const need = s.total + s.toBook.length;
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
    <EngineBlock engine={engine} />
    {conflicts > 0 && <PartRows data="conflicts" rows={[{ key: 'conflicts', label: 'Between your vendors', val: conflicts + (conflicts === 1 ? ' conflict' : ' conflicts'), warn: true, go: a.vendors }]} />}
    {hired.length > 0 && <PartRows data="vendors" rows={hired.map(row)} />}
    {helping.length > 0 && <><h2 className="psh">Helping, not hired</h2><PartRows data="helping" rows={helping.map(row)} /></>}
    <PartRows data="suggest" rows={[{ key: 'suggest', label: 'People this kind of event usually needs', go: a.vendorsSuggest || a.vendors }]} />
  </>);
  // HIRING HANDS OVER (?neu=1; canvas HO3; partDone.hiringDoneCopy): every step
  // done, the page names who is locked in and hands over to the plan's next step.
  const hDone = neuIsOn() && hired.length > 0 && pathStatus(path) === 'done'
    ? hiringDoneCopy({ hired, said, owed: s.owed.length, lead: engine && (engine.lead || engine.planNext) }) : null;
  return (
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
      more={[[
        { key: 'everyone', label: 'Everyone, card by card', sub: 'Status, contact, the day, money and paperwork', go: a.vendors },
        { key: 'market', label: 'Which market you’re in', sub: 'Sets the price ranges', go: a.vendors },
        { key: 'suggest', label: 'People this kind of event usually needs', go: a.vendorsSuggest || a.vendors },
        { key: 'csv', label: 'Download the vendor list as a spreadsheet', go: a.exportCsv },
      ]]} />
  );
}
