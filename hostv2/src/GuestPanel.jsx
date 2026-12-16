// ─── THE IN-PLACE GUEST PANEL (owner 12/15/2026) ─────────────────────────────────────────────────────────────
// Seats, Food and the other surfaces where a guest's fact moves a number each get a "Guests" key (GuestsKey). It opens THIS panel over the
// surface: the guests that surface needs (filter), a tap on one opens the existing guest sheet pieces (GuestDetail, the same ones the Guests
// part uses), and an "Add a guest" box writes through addNamesEdit. Everything reads and writes the one guest list through the shell's
// save, so the surface under it shows the new number the moment the panel closes. Focus returns to the key that opened it (Sheet's rule).
// No lit key: the panel has rows and one text box, and the surface keeps its own one lit key.
import { useState } from 'react';
import { createPortal } from 'react-dom';
import Sheet from '@app/guestsKit/Sheet.jsx';
import { GuestDetail } from '@app/guestsKit/GuestsPage.jsx';
import { addNamesEdit, nameLines } from '@app/lib/guestEdits';
import { buildSeatingPlan } from '@app/lib/seatingPlan';
import { guestNeedLists } from '@app/lib/dietRows';
import { guestMeal } from '@app/lib/guestMeal';
import { openGuestPanel, closeGuestPanel, useGuestPanel } from './guestPanelStore.js';

const comingRow = (g) => !!g && !/^n/i.test(String(g.rsvp || ''));
const needsOf = (g) => { const l = guestNeedLists(g); return [...l.allergies, ...l.diets, l.note].filter(Boolean); };
// What each surface needs. `addRsvp`: a guest added from a surface about who is coming is coming.
const FILTERS = {
  unseated: { title: 'Guests who need a seat', empty: 'Everyone who is coming has a seat.', addRsvp: 'Yes', pick: (ev) => buildSeatingPlan(ev).unassigned },
  dietary: { title: 'Guests and what they eat', empty: 'No guests yet.', addRsvp: '', pick: (ev) => (ev.guests || []).filter((g) => comingRow(g) && (needsOf(g).length || guestMeal(g) !== 'Standard')) },
  all: { title: 'Guests', empty: 'No guests yet.', addRsvp: '', pick: (ev) => (ev.guests || []).filter(Boolean) },
};
const subOf = (g) => [guestMeal(g) !== 'Standard' ? guestMeal(g) : null, ...needsOf(g)].filter(Boolean).join(' · ');
const chev = <svg className="gk-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;

/** The key a surface wears. A quiet text key (never the lit one), 44px tall. */
export function GuestsKey({ filter = 'all', label = 'Guests', count = null, className = '' }) {
  return (
    <button type="button" className={('link gp-key ' + className).trim()} data-guests-key={filter} style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, padding: '0 4px' }}
      onClick={() => openGuestPanel(filter)}>{label}{count != null ? ' · ' + count : ''}</button>
  );
}

export function GuestPanel({ event, save, filter, onDone, neu = false }) {
  const f = FILTERS[filter] || FILTERS.all;
  const [openId, setOpenId] = useState(null);
  const [text, setText] = useState('');
  const guests = Array.isArray(event.guests) ? event.guests : [];
  const rows = f.pick(event);
  const opened = openId != null ? guests.find((g) => g && g.id === openId) : null;
  const add = () => {
    const lines = nameLines(text);
    const ed = addNamesEdit(event, lines);
    if (!ed) return;
    const before = new Set(guests.map((g) => g.id));
    const patch = f.addRsvp ? { ...ed.patch, guests: ed.patch.guests.map((g) => (before.has(g.id) ? g : { ...g, rsvp: f.addRsvp })) } : ed.patch;
    if (save({ patch, msg: ed.msg })) setText('');
  };
  return (
    <div className="gk gk-v2 gk-panelhost" data-guest-panel={filter}>
      <Sheet label={opened ? opened.name : f.title} onDone={onDone}>
        <div className="grabber" aria-hidden="true" />
        <div className="sheethead"><h2>{opened ? opened.name : f.title}</h2><button className="link" onClick={opened ? () => setOpenId(null) : onDone}>{opened ? 'Back' : 'Done'}</button></div>
        {opened ? (
          <GuestDetail key={opened.id} ev={event} g={opened} i={guests.indexOf(opened)} save={save} onDone={() => setOpenId(null)} neu={neu} />
        ) : (<>
          {rows.length ? (
            <div className="grp" data-guest-panel-list>
              {rows.map((g) => (
                <button key={g.id} type="button" className="row gk-go" data-guest-panel-row={g.id} style={{ minHeight: 44 }} onClick={() => setOpenId(g.id)}>
                  <span className="nm">{g.name}{subOf(g) ? <small>{subOf(g)}</small> : null}</span>{chev}
                </button>
              ))}
            </div>
          ) : <p className="fine" data-guest-panel-empty>{f.empty}</p>}
          <div className="grp" data-guest-panel-add>
            <input className="gk-field" aria-label="Add a guest" placeholder="Add a guest: name, then email or phone" value={text} style={{ minHeight: 44 }}
              onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && text.trim()) { e.preventDefault(); add(); } }} />
            <button type="button" className="row gk-go" data-guest-panel-addgo disabled={!text.trim()} style={{ minHeight: 44 }} onClick={add}><span className="nm">Add a guest</span></button>
          </div>
        </>)}
      </Sheet>
    </div>
  );
}

/** Mounted once in the shell: draws the panel whenever a surface has opened it. */
export default function GuestPanelHost({ event, save, neu }) {
  const st = useGuestPanel();
  if (!st || !event) return null;
  // In a portal on the body: the part pages (Seats, Food) are their own layer there, and a panel drawn inside the shell's tree sits under them.
  return createPortal(<div data-neu={neu ? '1' : undefined}><GuestPanel key={st.filter} event={event} save={save} filter={st.filter} neu={neu} onDone={closeGuestPanel} /></div>, document.body);
}
