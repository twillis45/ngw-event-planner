// ─── DATE & TIME IN THE DEPTH LOOK (?neu=1; canvas DT1-DT6, owner 12/10) ──────────
// The day, the arrival time and the dates to offer as one raised page: a big date, a question card when
// something is still asked, three keys (Doors, Change the day, Your calendar), and the poll (A/B/C) as its own
// view. Nothing here owns a write or a fact: the day goes through the shell's one date write
// (a.commitDates, the From / To editor's confirm), the hour through writeStartTime (a.useTime, a.confirmTime),
// the poll through patchEvent (a.poll.write, a.usePoll). The native date and time inputs are not on this page.
import { useState } from 'react';
import { STATUS } from './statusLegend.js';
import { clockShort, parseClock } from '@app/lib/clock';
import Sheet from '@app/guestsKit/Sheet.jsx';
import { dateEditorSays, PICK_THE_DAY, DATES_OWED } from '@app/lib/eventDates';
import { localISO, spanNights } from '@app/lib/dates';

const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const iso = (y, m, d) => y + '-' + String(m + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0');
const parse = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || '')); return m ? { y: +m[1], m: +m[2] - 1, d: +m[3] } : null; };
const dow = (s) => { const p = parse(s); return p ? new Date(p.y, p.m, p.d, 12).getDay() : 0; };
/** "Sat, Dec 12" */
export const shortDay = (s) => { const p = parse(s); return p ? WD[dow(s)] + ', ' + MONTHS[p.m].slice(0, 3) + ' ' + p.d : ''; };
/** "3 PM" / "3:30 PM" from "15:30". */
// Reads "17:00" AND the "5:00 PM" a plan made from a sentence stores, through the one clock reader (lib/clock): the digits alone read "5:00 PM" as 5 AM.
export const twelve = (t) => clockShort(t) || null;
const initials = (name) => { const w = String(name || '').trim().split(/\s+/).filter(Boolean); return ((w[0] || '')[0] || '') + ((w.length > 1 ? w[w.length - 1][0] : '') || ''); };
const chevron = <svg className="neu-dt-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;
const light = (st) => <i className={'neu-light ' + (st === 'done' ? 'is-done' : st === 'needs' ? 'is-needs' : st === 'now' ? 'is-now' : 'is-open')} aria-hidden="true" />;

/** The lights under the Back link: one per step of the part's path, and how many are done. */
export function NeuDateKick({ steps }) {
  const list = (steps || []).filter(Boolean);
  const done = list.filter((x) => x.state === 'done').length;
  const now = list.find((x) => x.state === 'now');
  return (
    <p className="neu-dt-kick" data-dt-kick>
      <span className="neu-dt-lights" aria-hidden="true">{list.map((x) => <span key={x.k}>{light(x.state === 'done' ? 'done' : x.state === 'now' ? 'now' : 'open')}</span>)}</span>
      <span className="neu-dt-kick-t">{now ? now.label : 'The day and the time'}</span>
      <span className="neu-dt-kick-n">{done} of {list.length}</span>
    </p>
  );
}

/** A raised plate of keys, one per row: light, words, chevron. rows: [{ key, st, t, sub, go }]. */
export function NeuDateRows({ rows }) {
  const list = (rows || []).filter(Boolean);
  if (!list.length) return null;
  return (
    <div className="neu-dt-rows" data-dt-rows>
      {list.map((r) => (
        <button key={r.key} type="button" className="neu-dt-row" data-dt-row={r.key} onClick={r.go}>
          {r.st ? light(r.st) : null}
          <span className="neu-dt-row-w"><span className="neu-dt-row-t">{r.t}</span>{r.sub ? <small>{r.sub}</small> : null}</span>
          {r.st ? <span className="neu-dt-row-s" data-dt-row-state={r.st}>{r.word || STATUS[r.st === 'done' ? 'done' : r.st === 'needs' ? 'needs' : r.st === 'now' ? 'next' : 'open'].word}</span> : null}
          {chevron}
        </button>
      ))}
    </div>
  );
}

/** The question card: the day (the month's Saturdays as tiles) or the hour (our time, one lit key). */
export function NeuDateAsk({ kicker, q, why, tiles, onTile, keyLabel, onKey, more, onMore, lit = true }) {
  return (
    <div className="neu-day-ask neu-dt-ask" data-dt-ask>
      <p className="neu-day-ask-e">{light('now')}{kicker}</p>
      <h2 className="neu-day-ask-q">{q}</h2>
      {why ? <p className="neu-day-ask-w">{why}</p> : null}
      {tiles && tiles.length > 0 && (
        <div className="neu-dt-tiles" data-dt-tiles>
          {tiles.map((t) => (
            <button key={t.iso} type="button" className="neu-key neu-dt-tile" data-dt-tile={t.iso} onClick={() => onTile(t.iso)}>
              <small>{t.wd}</small><b>{t.d}</b>
            </button>
          ))}
        </div>
      )}
      {keyLabel ? <button type="button" className={'neu-key is-big' + (lit ? ' is-lit' : '')} data-dt-key onClick={onKey}>{keyLabel}</button> : null}
      {more ? <button type="button" className="neu-dt-link" data-dt-more onClick={onMore}>{more}</button> : null}
    </div>
  );
}

// ── THE DAY SHEET (canvas DT5): a month of keys, From and To, one lit key that writes ────────────────────────
// `commit(from, to)` is the caller's write: the shell's one date write for the plan, or the poll's range write.
export function NeuDaySheet({ event, a, title, from0, to0, isPlan, commitLabel, onCommit, onClose, onRemove }) {
  const today = localISO(new Date());
  // No day yet: open on the month the host named (event.targetMonth, month 0-11), else today.
  const tm = event.targetMonth;
  const named = !from0 && !event.date && tm && tm.year != null && tm.month != null && Number.isInteger(+tm.year) && Number.isInteger(+tm.month) ? { y: +tm.year, m: +tm.month } : null;
  const start = parse(from0) || named || parse(today);
  const [view, setView] = useState({ y: start.y, m: start.m });
  const [from, setFrom] = useState(from0 || '');
  const [to, setTo] = useState(to0 || '');
  const [field, setField] = useState('from');
  const dirty = from !== (from0 || '') || to !== (to0 || '');
  const says = dateEditorSays({ dateShown: from, endShown: to, datesToConfirm: event.datesToConfirm, dirty: true });
  const ok = !!from && !says.guard && dirty;
  const first = new Date(view.y, view.m, 1, 12).getDay();
  const days = new Date(view.y, view.m + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < first; i += 1) cells.push(null);
  for (let d = 1; d <= days; d += 1) cells.push(iso(view.y, view.m, d));
  const shift = (n) => setView((v) => { const t = new Date(v.y, v.m + n, 1, 12); return { y: t.getFullYear(), m: t.getMonth() }; });
  const pick = (s) => {
    if (field === 'from') { setFrom(s); if (to && to <= s) setTo(''); } else setTo(s);
  };
  const nights = from && to ? spanNights({ date: from, endDate: to }) : 0;
  const label = commitLabel
    ? commitLabel(from, to)
    : !from ? PICK_THE_DAY : (event.date ? (to && nights > 0 ? says.button || 'Move everything to these dates' : 'Move everything to ' + shortDay(from)) : (to && nights > 0 ? 'Set ' + shortDay(from) + ' to ' + shortDay(to) : 'Set it for ' + shortDay(from)));
  return (
    <Sheet label={title} onDone={onClose}>
      <div className="grabber" aria-hidden="true" />
      <div className="sheethead"><h2>{title}</h2><button className="link" onClick={onClose}>Cancel</button></div>
      <div className="neu-dt-sheet" data-dt-daysheet>
        {event.datesToConfirm ? <p className="neu-dt-note" data-dt-owed>{DATES_OWED}</p> : null}
        <div className="neu-dt-fields" role="group" aria-label="Which days">
          <button type="button" className="neu-key neu-dt-field" aria-pressed={field === 'from'} data-dt-field="from" onClick={() => setField('from')}><small>First day</small><b>{from ? shortDay(from) : 'Pick it'}</b></button>
          <button type="button" className="neu-key neu-dt-field" aria-pressed={field === 'to'} data-dt-field="to" onClick={() => setField('to')} disabled={!from}><small>Last day</small><b>{to ? shortDay(to) : 'Same day'}</b></button>
        </div>
        <div className="neu-dt-cal" data-dt-cal>
          <div className="neu-dt-cal-h">
            <button type="button" className="neu-key neu-dt-nav" aria-label="Earlier month" onClick={() => shift(-1)}>‹</button>
            <b>{MONTHS[view.m]} {view.y}</b>
            <button type="button" className="neu-key neu-dt-nav" aria-label="Later month" onClick={() => shift(1)}>›</button>
          </div>
          <div className="neu-dt-cal-w" aria-hidden="true">{WD.map((w) => <span key={w}>{w[0]}</span>)}</div>
          <div className="neu-dt-cal-g">
            {cells.map((s, i) => {
              if (!s) return <span key={'b' + i} />;
              const past = s < today && s !== from0;
              const inSpan = from && to && s > from && s < to;
              const edge = s === from || s === to;
              return (
                <button key={s} type="button" className={'neu-dt-day' + (edge ? ' is-on' : '') + (inSpan ? ' is-span' : '') + (s === today ? ' is-today' : '')}
                  aria-pressed={edge} disabled={past || (field === 'to' && s <= from)} data-dt-day={s} aria-label={shortDay(s)} onClick={() => pick(s)}>{parse(s).d}</button>
              );
            })}
          </div>
        </div>
        {from && to ? <button type="button" className="neu-dt-link" data-dt-oneday onClick={() => { setTo(''); setField('from'); }}>Make it one day</button> : null}
        {says.guard && from ? <p className="neu-dt-note" role="status">{says.guard}</p> : null}
        {!from ? null : <p className="neu-dt-fine" data-dt-line>{says.line}</p>}
        <button type="button" className="neu-key is-lit is-big" data-dt-commit disabled={!ok} onClick={() => { if (onCommit(from, to)) onClose(); }}>{label}</button>
        {isPlan && event.date ? <p className="neu-dt-fine neu-dt-center">Undo comes with it — every step, reminder and deadline moves back.</p> : null}
        {onRemove ? <button type="button" className="neu-dt-link" data-dt-remove onClick={() => { onRemove(); onClose(); }}>Take this range off the invite</button> : null}
      </div>
    </Sheet>
  );
}

// ── THE TIME SHEET: the hour and the minute as keys, the arrival time's setter ─────────────────────────────────
export function NeuTimeSheet({ title, why, start, proposal, onSet, onRemove, removeWords, onClose }) {
  // The sheet opens on the stored time through the one clock reader: "5:30 PM" and "17:30" both open on 5:30 PM (the digits alone opened "5:30 PM" on AM and saved 05:30).
  const t0 = [parseClock(start), parseClock(proposal), 900].find((x) => x != null);
  const h24 = Math.floor(t0 / 60);
  const [pm, setPm] = useState(h24 >= 12);
  const [h, setH] = useState(h24 % 12 || 12);
  const [min, setMin] = useState(String(t0 % 60).padStart(2, '0'));
  const hhmm = String(((h % 12) + (pm ? 12 : 0))).padStart(2, '0') + ':' + min;
  const mins = ['00', '15', '30', '45'];
  if (!mins.includes(min)) mins.push(min);
  return (
    <Sheet label={title} onDone={onClose}>
      <div className="grabber" aria-hidden="true" />
      <div className="sheethead"><h2>{title}</h2><button className="link" onClick={onClose}>Cancel</button></div>
      <div className="neu-dt-sheet" data-dt-timesheet>
        <div className="neu-dt-ampm" role="group" aria-label="Morning or afternoon">
          <button type="button" className="neu-key" aria-pressed={!pm} data-dt-ampm="am" onClick={() => setPm(false)}>AM</button>
          <button type="button" className="neu-key" aria-pressed={pm} data-dt-ampm="pm" onClick={() => setPm(true)}>PM</button>
        </div>
        <div className="neu-dt-hours" role="group" aria-label="Hour">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((x) => <button key={x} type="button" className="neu-key neu-dt-hr" aria-pressed={h === x} data-dt-hour={x} onClick={() => setH(x)}>{x}</button>)}
        </div>
        <div className="neu-dt-mins" role="group" aria-label="Minute">
          {mins.map((x) => <button key={x} type="button" className="neu-key neu-dt-hr" aria-pressed={min === x} data-dt-min={x} onClick={() => setMin(x)}>:{x}</button>)}
        </div>
        {why ? <p className="neu-dt-fine">{why}</p> : null}
        <button type="button" className="neu-key is-lit is-big" data-dt-commit onClick={() => { onSet(hhmm); onClose(); }}>Set it to {twelve(hhmm)}</button>
        {onRemove ? <button type="button" className="neu-key" data-dt-remove onClick={() => { onRemove(); onClose(); }}>{removeWords}</button> : null}
      </div>
    </Sheet>
  );
}

// ── DATES TO OFFER (canvas DT4): A / B / C, who can make each one as lights and initials ───────────────────────
export function NeuDatePoll({ event, poll, onUse, onEdit, onAdd, onClear, lead }) {
  const { raw, tally, live, offline, max } = poll;
  const byId = Object.fromEntries(tally.rows.map((r) => [r.id, r]));
  const rows = raw.slice(0, max);
  const [picked, setPicked] = useState(null);
  const sel = rows.some((o) => o.id === picked) ? picked : (lead && rows.some((o) => o.id === lead) ? lead : (rows.find((o) => byId[o.id]) || {}).id || null);
  const top = Math.max(0, ...tally.rows.map((r) => r.count));
  const guests = (Array.isArray(event.guests) ? event.guests : []).filter((g) => g && String(g.name || '').trim());
  const L = (i) => String.fromCharCode(65 + i);
  const used = (o) => event.dateOptionUsed === o.id && event.date === o.start;
  const selRow = rows.find((o) => o.id === sel);
  const selIdx = rows.findIndex((o) => o.id === sel);
  const note = !live
    ? 'Guests tick the dates that work on their invite, and the answers come back through your account. Sign in to ask — until then nobody can answer, and nothing is counted.'
    : offline ? 'You’re offline. Answers already in are below; new ones load when you’re back online.'
    : tally.rows.length ? 'On the invite: guests tick the dates that work when they open their link.' : 'Add up to three date ranges. Guests tick every one that works on their invite, before they say if they’re coming.';
  return (
    <div className="neu-dt-poll" data-neu-date-poll data-date-poll>
      {rows.length === 0 ? <p className="neu-dt-fine" data-dt-empty>No ranges on the invite yet.</p> : null}
      <div className="neu-dt-opts" role="radiogroup" aria-label="Dates to offer">
        {rows.map((o, i) => {
          const t = byId[o.id];
          const who = guests.filter((g) => Array.isArray(g.datePicks) && g.datePicks.includes(o.id));
          const showTally = (live || tally.answered > 0) && t;
          const lit = t && t.count > 0 && t.count === top;
          const isUsed = used(o);
          return (
            <button key={o.id} type="button" role="radio" aria-checked={sel === o.id} className={'neu-dt-opt' + (sel === o.id ? ' is-sel' : '')} data-date-option={o.id} data-dt-opt={L(i)} onClick={() => setPicked(o.id)}>
              <span className="neu-dt-opt-l">{L(i)}</span>
              <span className="neu-dt-opt-w">
                <span className="neu-dt-opt-t">{t ? t.label : 'Dates not set'}</span>
                {showTally ? <small data-date-tally>{t.count ? t.count + ' can make it' : 'Nobody has ticked this one yet'}</small> : null}
              </span>
              {isUsed ? <span className="neu-dt-opt-u">{light('done')}Your dates</span>
                : <span className="neu-dt-opt-p" aria-hidden="true">{who.slice(0, 4).map((g) => <span key={g.id || g.name} className="neu-dt-av">{initials(g.name)}</span>)}{who.length > 4 ? <span className="neu-dt-av">+{who.length - 4}</span> : null}{lit ? light('now') : null}</span>}
            </button>
          );
        })}
      </div>
      {selRow ? (
        <div className="neu-dt-optkeys">
          {byId[selRow.id] && !used(selRow)
            ? <button type="button" className="neu-key is-lit is-big" data-dt-use onClick={() => onUse(selRow.id)}>Use these dates · {L(selIdx)}</button> : null}
          <button type="button" className="neu-key" data-dt-edit onClick={() => onEdit(selRow)}>Change {L(selIdx)}’s dates</button>
        </div>
      ) : null}
      <div className="neu-dt-pair">
        {raw.length < max ? <button type="button" className="neu-key" data-dt-add onClick={onAdd}>{raw.length ? 'Add a range' : 'Add a range'}</button> : null}
        {raw.length > 0 ? <button type="button" className="neu-key" data-dt-clear onClick={onClear}>Take it off the invite</button> : null}
      </div>
      <p className="neu-dt-fine" data-dt-note>{note}</p>
    </div>
  );
}
