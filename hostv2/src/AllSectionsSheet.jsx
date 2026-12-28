// ─── ALL SECTIONS (Wave 1 leftovers; owner, 12/1/2026) ──────────────────────
// The body of the `sections` sheet, in the shared frame. The guaranteed,
// labeled door to every surface (host friction audit #1): a directory only,
// built from lib/sectionDirectory (the one list the rail also reads), so it
// holds no event data. The tall iPad and the phone's pill open it as the index
// (owner rulings, 11/22 and 11/23/2026): the search field, the doors as flat
// tiles, "Feeling stuck?" beside Ask, and the pass at the foot. Elsewhere below
// the rail it is the same doors as rows with their line. Approved renders:
// https://claude.ai/artifact/JzxnFWZS9CzmmTnh1VdAZS (the tiles lose their
// border and wear the Your plan panel fill, UX_12 §3).
import ContactLink, { contactHref } from './ContactLink.jsx';
import { useRef, useState } from 'react';
import { sectionIcon } from './sectionIcons';
import { initialsOf, handOffText } from '@app/lib/partOwners';
import './shellLists.css';
import { Glyph } from './glyphs';
import { planGroups } from './planDoors.js';
import { PASS_DOOR } from './planDoorIds.js';
import BringerPicker from './BringerPicker';

// WHOSE PARTS (concepts C10 and C11, owner 12/8/2026). A part belongs to whoever
// owns its open checklist steps (lib/partOwners). The doors carry that person's
// initials; "Whose parts?" dims every door that isn't theirs; HOLDING a door
// opens the hand-off: pick a person, and every open step of that part becomes
// theirs (one patch, with the shell's Undo). Then "Text them" opens the host's
// own Messages app with the words — nothing is sent from here. A co-host whose
// host keeps hand-offs (041) sees the names but cannot hold to hand off.
const HOLD_MS = 500;
function useHold(onHold) {
  const t = useRef(null); const held = useRef(false);
  const start = (arg) => { held.current = false; clearTimeout(t.current); t.current = setTimeout(() => { held.current = true; onHold(arg); }, HOLD_MS); };
  const stop = () => clearTimeout(t.current);
  const swallow = () => { const h = held.current; held.current = false; return h; };
  return { start, stop, swallow };
}

function WhoseParts({ people, who, setWho }) {
  const keys = [{ v: null, t: 'Everyone' }, { v: '', t: 'You' }, ...people.map((n) => ({ v: n, t: n }))];
  return (
    <div className="actions-row" role="group" aria-label="Whose parts?" data-whose-parts style={{ flexWrap: 'wrap', gap: 6, margin: '0 0 var(--sp-3)' }}>
      {keys.map((k) => (
        <button key={String(k.v)} type="button" className="mini" aria-pressed={who === k.v} onClick={() => setWho(k.v)}>{k.t}</button>
      ))}
    </div>
  );
}

function HandOff({ door, owner, people, guests, hostName, planName, onHandOff, onClose }) {
  const [pick, setPick] = useState(null);
  const [other, setOther] = useState('');
  const [done, setDone] = useState(null);
  const name = pick === '__other' ? other.trim() : pick;
  const choices = [{ v: '', t: hostName ? 'You (' + hostName + ')' : 'You' }, ...people.filter((n) => n !== (owner && owner.owner)).map((n) => ({ v: n, t: n })), { v: '__other', t: 'Someone else' }];
  if (done) {
    const text = handOffText({ name: planName }, door.label, done.name, done.count);
    return (
      <div className="sl-panel" data-hand-off="done" style={{ padding: 'var(--sp-3)', marginBottom: 'var(--sp-3)' }}>
        <p className="grounding" style={{ margin: '0 0 var(--sp-2)' }}>{done.name ? `${door.label} is ${done.name}’s now — ${done.count === 1 ? '1 open step' : done.count + ' open steps'}.` : `${door.label} is yours again.`}</p>
        <div className="actions-row">
          {done.name && <ContactLink kind="text" draft name={done.name} several data-hand-off-text href={contactHref('text', '', { body: text, anyone: true })} />}
          <button type="button" className="mini" onClick={onClose}>Done</button>
        </div>
        {done.name && <p className="grounding" style={{ margin: 'var(--sp-2) 0 0', fontSize: 'var(--t-note)' }}>Opens your own Messages app with the words. Nothing is sent from here.</p>}
      </div>
    );
  }
  return (
    <div className="sl-panel" data-hand-off="pick" style={{ padding: 'var(--sp-3)', marginBottom: 'var(--sp-3)' }}>
      <h3 className="sl-gt sl-handoff-t">Hand off {door.label}</h3>
      <p className="grounding" style={{ margin: '0 0 var(--sp-2)' }}>They get every open step of it{owner && owner.open ? ` (${owner.open})` : ''}, and you can text them that it’s theirs.</p>
      <div className="actions-row" role="group" aria-label={'Hand ' + door.label + ' to'} style={{ flexWrap: 'wrap', gap: 6 }}>
        {choices.map((c) => <button key={c.v} type="button" className="mini" aria-pressed={pick === c.v} onClick={() => setPick(c.v)}>{c.t}</button>)}
      </div>
      {pick === '__other' && (
        <BringerPicker guests={(guests || []).filter((g) => g && !people.includes(String(g.name || '').trim()))} value={other} onChange={setOther}
          label="Their name" placeholder="Their name" style={{ marginTop: 'var(--sp-2)' }} fieldStyle={{ fontSize: 'var(--t-input)' }} />
      )}
      <div className="actions-row" style={{ marginTop: 'var(--sp-2)' }}>
        <button type="button" className="cta" data-hand-off-give disabled={pick === null || (pick === '__other' && !name)}
          onClick={() => { const h = onHandOff(door.k, door.label, name || ''); setDone({ name: name || '', count: (h && h.count) || 0 }); }}>
          {pick === null ? 'Pick someone' : name ? `Give ${door.label} to ${name}` : `Take ${door.label} back`}
        </button>
        <button type="button" className="mini" onClick={onClose}>Cancel</button>
      </div>
    </div>
  );
}

export default function AllSectionsSheet({ groups, index, go, onSearch, passNote, Hero, owners = {}, people = [], guests = [], hostName = '', canHandOff = false, onHandOff, planName = '' }) {
  const [who, setWho] = useState(null);
  const [handing, setHanding] = useState(null);
  const hold = useHold((door) => { if (canHandOff && onHandOff && owners[door.k] && owners[door.k].open) setHanding(door); });
  const named = Object.values(owners).some((o) => o && o.owner);
  const showWho = named || people.length > 0;
  const ownerOf = (k) => owners[k] || null;
  const dim = (k) => { if (who === null) return false; const o = ownerOf(k); return !(o && o.open && o.owner === who); };
  const badge = (k) => { const o = ownerOf(k); return o && o.owner ? <em className="tt-owner" aria-label={'Owned by ' + o.owner}>{initialsOf(o.owner)}</em> : null; };
  const holdProps = (r) => ({
    onPointerDown: () => hold.start(r), onPointerUp: hold.stop, onPointerLeave: hold.stop, onPointerCancel: hold.stop,
    onContextMenu: (e) => { if (canHandOff && ownerOf(r.k) && ownerOf(r.k).open) e.preventDefault(); },
  });
  const openDoor = (k) => { if (hold.swallow()) return; go(k); };
  const handOffPanel = handing ? <HandOff door={handing} owner={ownerOf(handing.k)} people={people} guests={guests} hostName={hostName} planName={planName} onHandOff={onHandOff} onClose={() => setHanding(null)} /> : null;
  const whoRow = showWho ? <WhoseParts people={people} who={who} setWho={setWho} /> : null;
  if (index) {
    const passRow = groups.flatMap((g) => g.rows).find((r) => r.k === PASS_DOOR);
    return (
      <div className="sl sl-index">
        <button type="button" className="tt-index-search" data-tt-index-search onClick={onSearch}>
          {sectionIcon('search')}<span>Search your plan</span>
        </button>
        {whoRow}{handOffPanel}
        {planGroups(groups).map((g) => {
          const rows = g.rows.filter((r) => r.k !== PASS_DOOR);
          return rows.length ? (
            <div key={g.title} className="tt-index-g">
              <div className="shelf-label">{g.title}</div>
              <div className="tt-tiles">
                {rows.map((r) => (
                  <button key={r.k} type="button" className="tt-tile" data-door={r.k} onClick={() => openDoor(r.k)} {...holdProps(r)}
                    data-dim={dim(r.k) ? '' : undefined}>
                    {sectionIcon(r.k)}<span>{r.label}</span>{badge(r.k)}
                  </button>
                ))}
              </div>
            </div>
          ) : null;
        })}
        {passRow && (
          <button type="button" className="tt-index-pass" data-door="pass" onClick={() => go('pass')}>
            {sectionIcon('pass')}<span className="tt-ip-l">{passRow.label}</span>
            <span className="tt-ip-r">{passNote()}<Glyph name="chevron" size={12} className="chev" /></span>
          </button>
        )}
      </div>
    );
  }
  return (
    <div className="sl">
      {/* The star is the count of doors, a real number from the same groups
          the list renders: conditional groups drop out when the plan lacks them. */}
      <Hero eyebrow="Places to go" star={String(groups.reduce((n, g) => n + g.rows.length, 0))} tone="ink"
        sub={canHandOff && named ? 'Every part of your plan, in one place — tap to open, hold to hand it off.' : 'Every part of your plan, in one place — tap any to open it.'} />
      {whoRow}{handOffPanel}
      {groups.map((g) => g.rows.length ? (
        <div key={g.title}>
          <h3 className="sl-gt">{g.title}</h3>
          <div className="sl-panel">
            {/* No data-door on these rows: it marks the index's tiles, whose one
                span is the label. A row's span holds its line too, so a reader of
                [data-door] > span (theNumbersAgree) took every row three times. */}
            {g.rows.map((r) => (
              <button key={r.k} type="button" className="later-row sec-row sl-row" onClick={() => openDoor(r.k)} {...holdProps(r)}
                data-dim={dim(r.k) ? '' : undefined}>
                {/* The rail's mark, one glyph per door at every width. */}
                {sectionIcon(r.k)}
                <span className="f-main">
                  <span className="f-name">{r.label}</span>
                  <span className="v-meta">{r.sub}</span>
                </span>
                {badge(r.k)}
                <Glyph name="chevron" size={12} className="chev" />
              </button>
            ))}
          </div>
        </div>
      ) : null)}
    </div>
  );
}
