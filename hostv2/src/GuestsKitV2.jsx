// ─── THE GUESTS KIT, IN HOSTV2 (owner, 11/27/2026: "Bring the guest workflow
// and screens from v4 with v2 styling") ─────────────────────────────────────
// The shared kit's screens (src/guestsKit), in hostv2's colors (guestsKitSkin.css maps the
// kit's tokens to hostv2's). Each page is a hostv2 sheet of kind 'guests-kit'
// whose `from` is the page before it, so the phone's Back walks back one page
// at a time through hostv2's own overlay history (HostShellV2, closeSheet).
// Saves go through hostv2's one write path (patchEvent), so its Undo line is
// the one on screen, in the page, never over it. G2c-1: behind ?guests=kit.
import GuestsPage from '@app/guestsKit/GuestsPage.jsx';
import InvitePage from '@app/guestsKit/InvitePage.jsx';
import InviteDesignPage from '@app/guestsKit/InviteDesignPage.jsx';
import NeuInviteDesign from './NeuInviteDesign.jsx';
import NeuGuestsBody from './NeuGuests.jsx';
import { AdultsOnlyWarning, AgeGroups } from './GuestAnswers.jsx';
import NeuGuestsPair from './NeuGuestsPair.jsx';
import PairTravelers from './PairTravelers.jsx';
import { isPairEvent } from '@app/lib/playbooks';
import { rowVoice } from '@app/lib/sectionDirectory';
import HoldToSend from './HoldToSend.jsx';
import InviteMessagePage from '@app/guestsKit/InviteMessagePage.jsx';
import InviteRulesPage from '@app/guestsKit/InviteRulesPage.jsx';
import UpdatesPage from '@app/guestsKit/UpdatesPage.jsx';
import UpdatesSummary from '@app/guestsKit/UpdatesSummary.jsx';
import QrSheet from '@app/guestsKit/QrSheet.jsx';
import { useEffect, useRef, useState } from 'react';
import { useLayout } from '@app/guestsKit/layout.js';
import { trapTab } from './trapTab.js';
import { KitHostContext } from '@app/guestsKit/kitHost.js';
import '@app/guestsKit/kit.css';
import './guestsKitSkin.css';
import './neu-updates.css';
import { Glyph } from './glyphs';

const TITLE = { guests: 'Guests', invite: 'Your invite', 'invite-design': 'Design your invite', 'invite-message': 'Message', 'invite-rules': 'Rules', updates: 'Updates and questions' };
const back = <Glyph name="chevron" back size={20} />;

/** Where the kit's layer sits: beside the rail, inside the frame (shared by the part pages). */
export function useKitBox() {
  // hostv2's section rail (wide screens) stays the left column, as the approved
  // iPad render drew it: the layer starts at its right edge. No rail, no offset.
  // And it stays inside the frame: at 1280 and up the frame is an inset card
  // (frameCorners), so the layer takes its top, right and bottom edges, where a
  // sheet sits, not the window's. A full-bleed frame gives 0s, as before.
  const [box, setBox] = useState(null);
  useEffect(() => {
    const read = () => {
      const r = document.querySelector('.srail');
      const w = document.querySelector('.stagewrap');
      // One pane and a menu button (601 to 1023 upright): the side view floats over the page and is never a column, open or closing
      // (owner 12/26/2026: a part opened from its own tile started 336px in).
      const rail = r && getComputedStyle(r).display !== 'none' && !(w && w.getAttribute('data-shell') === 'pane') ? r.getBoundingClientRect() : null;
      // A scaled phone silhouette is the layer's own containing block: no inset.
      // So is the stage while a keyboard is up (html[data-kb], styles.css: contain:layout): no inset, and the rail is read from the stage's edge.
      const s = w ? getComputedStyle(w) : null;
      const holds = !!s && /layout|paint|strict|content/.test(s.contain);
      const f = w && !holds && s.transform === 'none' ? w.getBoundingClientRect() : null;
      const inset = f ? {
        top: Math.round(f.top + w.clientTop), bottom: Math.round(window.innerHeight - f.bottom + w.clientTop),
        right: Math.round(window.innerWidth - f.right + w.clientLeft),
      } : {};
      // The portrait shell's sidebar (?shell=new) sits off the page until its menu
      // opens it: off the page, it is no column.
      const left = rail && rail.width > 0 && rail.left >= 0 ? Math.round(rail.right - (holds ? w.getBoundingClientRect().left + w.clientLeft : 0)) : 0;
      const next = { ...(left ? { left } : {}), ...Object.fromEntries(Object.entries(inset).filter(([, v]) => v > 0)) };
      // The same measure keeps the same object: a new one replays the part page's entrance (PartsKitV2).
      setBox((was) => (JSON.stringify(was || {}) === JSON.stringify(next) ? was : Object.keys(next).length ? next : null));
    };
    read();
    window.addEventListener('resize', read);
    // The stage changes height with no resize of the window when an iOS keyboard opens or closes (keyboardSight.js), so the stage
    // itself is watched: a page opened over the keyboard kept its short measure once it closed (owner's iPad, 12/30/2026).
    const stage = document.querySelector('.stagewrap');
    const ro = stage && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(read) : null;
    if (ro) ro.observe(stage);
    return () => { window.removeEventListener('resize', read); if (ro) ro.disconnect(); };
  }, []);
  return box;
}

/**
 * @param {object} p
 * @param {object} p.event       the plan
 * @param {string} p.page        'guests' | 'invite' | 'invite-design' | 'updates'
 * @param {string} p.backTo      the label of where Back goes ("Your plan", or the page before)
 * @param {Function} p.save      a shared edit ({ patch, msg }) → saved through patchEvent
 * @param {Function} p.push      open a page over this one
 * @param {Function} p.onBack    back one page (closeSheet)
 * @param {boolean} p.sample     a sample plan
 * @param {object} p.actions     hostv2's own sheets for the kit's steps (kitHost.js), so nothing points elsewhere
 * @param {object} p.status      hostv2's saved line ({ msg, ok, action, onAction }), shown in the page
 * @param {string} p.openSheet   a sheet the page opens on, from a hostv2 door (?parts=new): 'sent' (What went out), 'send', 'words', 'copy' (Your invite), 'nudge' (Guests), 'photos', 'everyone' (Updates and questions)
 * @param {object} p.qr          the guest QR over this page ({ dataUrl, onShare, onDone }), ?parts=new
 */
export default function GuestsKitV2({ event, page, backTo, save, push, onBack, sample, actions, status = null, openSheet = null, qr = null, handoff = null, neu = false }) {
  const layout = useLayout();
  const box = useKitBox();
  // A MODAL PAGE TAKES THE KEYBOARD IN AND GIVES IT BACK (dead-ends audit F7, 12/14/2026: Who's going and Messages are aria-modal, but focus
  // stayed on the row behind them). The same once-on-arrival rule as PartsKitV2: focus goes to the page unless it is already inside, and on
  // close returns to what opened it.
  const kitRef = useRef(null);
  useEffect(() => {
    const el = kitRef.current, opener = document.activeElement;
    if (!el) return undefined;
    if (!el.contains(opener)) el.focus({ preventScroll: true });
    // TAB STAYS IN THE DIALOG (dead-ends round 2, 12/15/2026): aria-modal promises it; on a phone Tab walked off the end of Messages. The one trap the
    // sheets use. It stands down while another modal (a sheet the kit opened) has the focus: that one's own trap holds the key.
    const onKey = (e) => {
      if (e.key !== 'Tab' || el.inert) return;
      const a = document.activeElement;
      if (a && !el.contains(a) && a.closest && a.closest('[role="dialog"]')) return;
      trapTab(el, e);
    };
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); if (opener && opener !== document.body && document.contains(opener) && typeof opener.focus === 'function') opener.focus({ preventScroll: true }); };
  }, []);
  // The saved line with its Undo, in the kit's own markup.
  const line = status ? (
    <p className={status.ok ? 'done' : 'fine'} role="status" aria-live="polite" data-done>
      {status.msg}{status.action && <> <button className="link" onClick={status.onAction}>{status.action}</button></>}{status.dismiss && <> <button className="link" onClick={status.dismiss}>Got it</button></>}
    </p>
  ) : null;
  // The back key alone: the depth look's invite card sets its own header under it (NeuInviteDesign).
  const backRow = <div className="navbar"><button className="backbtn" onClick={onBack} aria-label={'Back to ' + backTo}>{back}{backTo}</button></div>;
  const navbar = (title, acts) => (<>
    {backRow}
    {acts ? <div className="ltrow"><h1 className="lt">{title}</h1>{acts}</div> : <h1 className="lt">{title}</h1>}
  </>);
  // The door's own name for this trip ("Who’s going"); a party keeps "Guests".
  const guestsTitle = (rowVoice(event, 'guests') || {}).label || TITLE.guests;
  const body = (
    <div className="gk-app pushed" key={page}>
      {page === 'guests' && isPairEvent(event) && <PairTravelers key={event.id} ev={event} save={save} nav={navbar('Who’s going')} />}
      {page === 'guests' && !isPairEvent(event) && <GuestsPage key={event.id} ev={event} save={save} answersCheck={<AdultsOnlyWarning event={event} apply={save} />} agesAsk={<AgeGroups event={event} apply={save} />} sample={sample} nav={(acts) => navbar(guestsTitle, acts)} status={line} onInvite={() => push('invite')} onInviteLate={() => push('invite', 'send')} onUpdates={() => push('updates')} layout={layout} openSheet={openSheet} handoff={handoff} />}
      {page === 'invite' && <InvitePage key={event.id} ev={event} save={save} nav={navbar(TITLE.invite)} status={line} onDesign={() => push('invite-design')} onMessage={() => push('invite-message')} onRules={() => push('invite-rules')} openSheet={openSheet} />}
      {page === 'invite-design' && <InviteDesignPage key={event.id} ev={event} save={save} nav={navbar(TITLE['invite-design'])} status={line} backRow={backRow} onBack={onBack} backTo={backTo} />}
      {page === 'invite-message' && <InviteMessagePage key={event.id} ev={event} save={save} nav={navbar(TITLE['invite-message'])} status={line} />}
      {page === 'invite-rules' && <InviteRulesPage key={event.id} ev={event} save={save} nav={navbar(TITLE['invite-rules'])} status={line} />}
      {page === 'updates' && (layout === 'split'
        ? <div className="gk-ga-split" data-ga-split>
            <UpdatesSummary ev={event} save={save} onOpenGuests={() => push('guests')} />
            <UpdatesPage key={event.id} ev={event} save={save} nav={navbar(TITLE.updates)} status={line} openSheet={openSheet} />
          </div>
        : <UpdatesPage key={event.id} ev={event} save={save} nav={navbar(TITLE.updates)} status={line} openSheet={openSheet} />)}
    </div>
  );
  // `sample` rides in the host context so every send sheet reads it from one place (owner, 12/8/2026).
  return (
    <KitHostContext.Provider value={actions ? { ...actions, sample: !!sample, ...(neu ? { neuInvite: NeuInviteDesign, neuGuests: NeuGuestsBody, neuGuestsPair: NeuGuestsPair, neuHold: HoldToSend } : null) } : null}>
      <div ref={kitRef} className="gk gk-v2" data-guests-kit={page} role="dialog" aria-modal="true" aria-label={page === 'guests' ? guestsTitle : TITLE[page]} tabIndex={-1} data-neu-ax-focus style={box || undefined}>
        {/* ONE FRAME AT EVERY LAYOUT (12/4/2026). The phone used to render the
            page bare and a tablet wrapped it, so turning a phone on its side (or
            an iPad across 600) remounted the page and dropped what she had typed.
            On a phone the frame is display:contents, so it lays out as before. */}
        <div className={layout === 'phone' ? 'gk-frame' : 'tablet ' + layout} data-layout={layout === 'phone' ? undefined : layout}>{body}</div>
        {qr && <QrSheet ev={event} dataUrl={qr.dataUrl} onShare={qr.onShare} onDone={qr.onDone} />}
      </div>
    </KitHostContext.Provider>
  );
}

export const GUESTS_KIT_TITLE = TITLE;
