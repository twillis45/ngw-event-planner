// CostSplitSheet — "Split the costs" (owner, 11/16/2026: "free, just the math").
//
// The host lists who's splitting and what each person paid; the app shows who
// pays whom, in as few payments as it can (lib/costSplit). Free on every
// event. NO MONEY MOVES THROUGH THE APP, and nothing here says otherwise: the
// host copies the summary into the group chat and people pay each other.
import { useState, useRef } from 'react';
import CityField from './CityField.jsx';
import BringerPicker from './BringerPicker.jsx';
import { readSplit, settle, transferLine, splitSummary, formatCents, splitDishes, dishFor } from '@app/lib/costSplit';
import { splitHeadline } from '@app/lib/sectionHeadlines';
import { Eyebrow, BigValue, GuideLine } from './parity/askKit';
import { randomId } from '@app/lib/eventIds';
import { SplitToken } from './NeuMoneySheets.jsx';
import { headingMap } from './headingRows.js';
import { MONEY_HINT, typedMoney } from '@app/lib/vendorMoney';

const newId = (p) => p + randomId(7);

// THE SHEET'S SECTIONS, ONE LIST (owner 12/15/2026: the right plate lists a page's real sections). The headings below read SPLIT_LABEL, and
// which of them draw (and their one-line summaries) come from splitSections, the same function the sidebar's plate reads, so they cannot drift.
export const SPLIT_HEADINGS = [{ k: 'who', label: 'Who’s splitting' }, { k: 'paid', label: 'What people paid' }, { k: 'result', label: 'Who pays whom' }];
export const SPLIT_LABEL = headingMap(SPLIT_HEADINGS);
export function splitSections(event, plan) {
  const split = readSplit(event, plan);
  const r = settle(split);
  const n = split.people.length;
  return [
    { k: 'who', label: SPLIT_LABEL.who, sub: n ? n + (n === 1 ? ' person' : ' people') : 'Nobody added yet' },
    ...(n > 0 ? [{ k: 'paid', label: SPLIT_LABEL.paid, sub: split.expenses.length ? split.expenses.length + ' listed' + (r.total ? ' · ' + formatCents(r.total) : '') : 'Nothing added yet' }] : []),
    ...(n > 1 && r.total > 0 ? [{ k: 'result', label: SPLIT_LABEL.result, sub: r.transfers.length ? r.transfers.length + (r.transfers.length === 1 ? ' payment' : ' payments') + ' to settle' : 'Everyone’s even' }] : []),
  ];
}

// `plan` is the shell's playbookFoodPlan: a receipt for a dish a guest brings
// is listed but not split (lib/costSplit, the reader Shop uses).
export default function CostSplitSheet({ event, plan, onSave, onLine, neu = false }) {
  const split = readSplit(event, plan);
  const r = settle(split);
  const shownSections = new Set(splitSections(event, plan).map((x) => x.k));
  const [name, setName] = useState('');
  const [who, setWho] = useState('');
  const [what, setWhat] = useState('');
  const [amount, setAmount] = useState('');
  const [selId, setSelId] = useState(null);   // the token the host tapped (depth look): its Remove shows
  const nameRef = useRef(null);

  // `brought`/`bringer` are read from foodOwner each time, never stored.
  const save = (next, msg) => onSave({ costSplit: { ...next, expenses: next.expenses.map(({ brought: _b, bringer: _n, ...x }) => x) } }, msg);
  const people = split.people;
  const expenses = split.expenses;
  const yesNames = (event.guests || [])
    .filter((g) => g && String(g.rsvp || '').toLowerCase() === 'yes' && String(g.name || '').trim())
    .map((g) => String(g.name).trim())
    .filter((n) => !people.some((p) => p.name.toLowerCase() === n.toLowerCase()));

  const addPeople = (names) => {
    const clean = names.map((n) => n.trim()).filter(Boolean)
      .filter((n, i, a) => a.findIndex((m) => m.toLowerCase() === n.toLowerCase()) === i)
      .filter((n) => !people.some((p) => p.name.toLowerCase() === n.toLowerCase()));
    if (!clean.length) return;
    save({ people: [...people, ...clean.map((n) => ({ id: newId('sp-'), name: n }))], expenses },
      clean.length === 1 ? `${clean[0]} is in the split.` : `${clean.length} people added to the split.`);
  };
  const removePerson = (id) => {
    const p = people.find((x) => x.id === id);
    save({ people: people.filter((x) => x.id !== id), expenses: expenses.filter((x) => x.who !== id) },
      `${p ? p.name : 'They'}’s out of the split${expenses.some((x) => x.who === id) ? ', with what they paid' : ''}.`);
  };
  const amt = typedMoney(amount);
  const canAdd = who && amt > 0;
  const addExpense = () => {
    if (!canAdd) return;
    const payer = people.find((p) => p.id === who);
    const dishId = dishFor(event, what, plan);
    save({ people, expenses: [...expenses, { id: newId('sx-'), who, what: what.trim(), amount: Math.round(amt * 100) / 100, ...(dishId ? { dishId } : {}) }] },
      `Added — ${payer ? payer.name : 'they'} paid ${formatCents(Math.round(amt * 100))}.`);
    setWhat(''); setAmount('');
  };
  const removeExpense = (id) => save({ people, expenses: expenses.filter((x) => x.id !== id) }, 'Removed.');
  const dishes = splitDishes(event, plan);
  const left = expenses.filter((x) => x.brought);
  const copy = async () => {
    const text = splitSummary(event, plan);
    try { await navigator.clipboard.writeText(text); onLine('Copied — paste it in the group chat.'); }
    catch { onLine('Copy didn’t work here — select the summary and copy it yourself.'); }
  };

  const resultEl = (
    shownSections.has('result') && (
      <div className="split-result" data-split-result style={{ margin: '0 0 var(--sp-5)' }}>
        <div className="shelf-label" style={{ margin: '0 0 var(--sp-2)' }}>{SPLIT_LABEL.result}</div>
        <p className="grounding" style={{ margin: '0 0 var(--sp-2)' }}>
          {formatCents(r.total)} total, split {people.length} ways — {formatCents(r.each)} each{r.people.some((p) => p.share !== r.each) ? ' (a cent more for some, so it adds up)' : ''}.
        </p>
        {left.length > 0 && (
          <p className="grounding" data-split-brought-note style={{ margin: '0 0 var(--sp-2)' }}>
            Left out: {left.map((x) => x.what).join(', ')} ({formatCents(r.brought)}) — a brought dish isn’t shared spending.
          </p>
        )}
        {r.transfers.length ? (
          <ul className="split-transfers" data-split-transfers>
            {r.transfers.map((t, i) => (neu
              ? <li key={i} className="neu-pays" aria-label={transferLine(t)}>
                  <SplitToken name={t.fromName} /><span className="neu-pays-w" aria-hidden="true">pays</span><SplitToken name={t.toName} /><span className="neu-pays-a">{formatCents(t.amount)}</span>
                </li>
              : <li key={i}>{transferLine(t)}</li>))}
          </ul>
        ) : <p className="grounding" style={{ margin: 0 }}>Everyone’s even — nobody owes anything.</p>}
        <button className={neu ? 'mini neu-key neu-copy' : 'mini'} style={{ marginTop: 'var(--sp-3)' }} data-split-copy onClick={copy}>Copy for the group chat</button>
      </div>
    )
  );

  return (
    <div data-cost-split className={neu ? 'neu-split' : undefined}>
      {/* The strong headline (owner, 11/29/2026; UX_12 §4): what is left to settle,
          from the same settle() the list below prints. */}
      {(() => { const h = splitHeadline(event, plan); return (
        <div className="sect-headline" data-section-headline>
          <Eyebrow>{h.label}</Eyebrow>
          <BigValue>{h.figure}</BigValue>
          {h.sub ? <GuideLine>{h.sub}</GuideLine> : null}
        </div>
      ); })()}
      {/* The headline's guide line already says what to add; say it once (round four, owner 12/12/2026). */}
      <p className="grounding" style={{ margin: '2px 0 var(--sp-4)' }}>
        {splitHeadline(event, plan).sub ? '' : 'Add who’s splitting and what each person paid. '}The app works out who pays whom — no money moves through the app; you settle up however you like.
      </p>

      {/* The answer leads: it is why the host opened the sheet. */}
      {!neu && resultEl}
      <div className="shelf-label" style={{ margin: '0 0 var(--sp-2)' }}>{SPLIT_LABEL.who}</div>
      {neu && (
        <div className="neu-toks" data-split-tokens role="group" aria-label="Who’s splitting">
          {people.map((p) => (
            <div key={p.id} className="neu-tok-cell">
              <SplitToken name={p.name} on={selId === p.id} label={p.name + (selId === p.id ? ', selected' : '')} onClick={() => setSelId(selId === p.id ? null : p.id)} />
              <span className="neu-tok-n">{String(p.name || '').split(/\s+/)[0]}</span>
            </div>
          ))}
          <div className="neu-tok-cell">
            <button type="button" className="neu-tok neu-tok-btn neu-tok-add" aria-label="Add someone to the split" onClick={() => { const f = nameRef.current && nameRef.current.querySelector('input, select'); if (f) f.focus(); }}><span className="neu-tok-i">+</span></button>
            <span className="neu-tok-n">Add</span>
          </div>
        </div>
      )}
      {neu && selId && people.some((p) => p.id === selId) && (() => { const p = people.find((x) => x.id === selId); return (
        <button className="mini neu-tok-rm" onClick={() => { setSelId(null); removePerson(p.id); }}>{expenses.some((x) => x.who === p.id) ? `Remove ${String(p.name || '').split(/\s+/)[0]} and what they paid` : `Remove ${String(p.name || '').split(/\s+/)[0]}`}</button>
      ); })()}
      {!neu && people.length > 0 && (
        <ul className="split-people" data-split-people>
          {people.map((p) => (
            <li key={p.id}>
              <span>{p.name}</span>
              <button className="mini" onClick={() => removePerson(p.id)}>{/* Names exactly what goes (cohesion G #56); Undo is in the toast. */}{expenses.some((x) => x.who === p.id) ? `Remove ${String(p.name || '').split(/\s+/)[0]} and what they paid` : `Remove ${String(p.name || '').split(/\s+/)[0]}`}</button>
            </li>
          ))}
        </ul>
      )}
      <div className="actions-row" style={{ alignItems: 'flex-end', flexWrap: 'wrap', margin: 'var(--sp-2) 0 0' }}>
        {/* Labeled (cohesion G, UX_11 rule 2). */}
        <label className="field-wrap" style={{ maxWidth: 220 }} ref={nameRef} onKeyDown={(e) => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { addPeople([name]); setName(''); } }}><span className="field-label">Add someone to the split</span>
          <BringerPicker guests={(event.guests || []).filter((g) => g && !people.some((p) => p.name.toLowerCase() === String(g.name || '').trim().toLowerCase()))}
            value={name} onChange={setName} label="Add someone to the split" placeholder="For example: Sam"
            className="ex-ph" fieldStyle={{ maxWidth: 'none', fontSize: 'var(--t-input)' }} /></label>
        <button className="mini" disabled={!name.trim()} onClick={() => { addPeople([name]); setName(''); }}>Add</button>
        {yesNames.length > 0 && (
          <button className="mini" data-split-add-yes onClick={() => addPeople(yesNames)}>
            Add the {yesNames.length} who said yes
          </button>
        )}
      </div>

      {shownSections.has('paid') && (
        <>
          <div className="shelf-label" style={{ margin: 'var(--sp-5) 0 var(--sp-2)' }}>{SPLIT_LABEL.paid}</div>
          {expenses.length > 0 && (
            <ul className="split-expenses" data-split-expenses>
              {expenses.map((x) => {
                const p = people.find((q) => q.id === x.who);
                return (
                  <li key={x.id}>
                    {neu ? <SplitToken name={p ? p.name : 'Someone'} /> : null}
                    {neu
                      ? <span className="neu-ex-t"><b>{p ? p.name : 'Someone'}</b>{x.what ? ` · ${x.what}` : ''}{x.brought ? <span data-split-brought> · brought, not split</span> : null}</span>
                      : <span><b>{p ? p.name : 'Someone'}</b> · {formatCents(Math.round(x.amount * 100))}{x.what ? ` · ${x.what}` : ''}{x.brought ? <span data-split-brought> · brought, not split</span> : null}</span>}
                    {neu ? <span className="neu-ex-a">{formatCents(Math.round(x.amount * 100))}</span> : null}
                    <button className="mini" aria-label={`Remove ${p ? p.name : 'this'}’s ${formatCents(Math.round(x.amount * 100))}`} onClick={() => removeExpense(x.id)}>Remove</button>
                  </li>
                );
              })}
            </ul>
          )}
          <div className="split-add" role="group" aria-label="Add what someone paid">
            <select className="field" value={who} onChange={(e) => setWho(e.target.value)} aria-label="Who paid">
              <option value="">Who paid?</option>
              {people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            {/* The plan's dishes are suggestions, not a closed list: what is typed stays as typed.
                CityField's search-and-pick, not a native datalist (a phone shows no list for one). */}
            <CityField placeholder="For what?" ariaLabel="What it was for" value={what} onChange={setWhat} minChars={0}
              suggest={(q) => dishes.filter((d) => d.label.toLowerCase().includes(q.toLowerCase())).map((d) => ({ value: d.label, label: d.label }))} />
            <input className="field" inputMode="decimal" placeholder="$0.00" aria-label="How much" value={amount}
              onChange={(e) => setAmount(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') addExpense(); }} />
            <button className="mini" disabled={!canAdd} onClick={addExpense}>Add it</button>
          </div>
          {amt === null ? <p className="grounding" role="alert">{MONEY_HINT}</p> : null}
        </>
      )}
      {neu && resultEl}
    </div>
  );
}

/** The plan row's one-line summary. */
export function splitRowSub(event, plan) {
  const split = readSplit(event, plan);
  const r = settle(split);
  if (!split.people.length) return 'who paid for what — the app does the math';
  if (!r.total && !r.brought) return `${split.people.length} splitting · nothing added yet`;
  return `${formatCents(r.total)} · ${r.transfers.length ? r.transfers.length + (r.transfers.length === 1 ? ' payment' : ' payments') + ' to settle' : 'everyone’s even'}`;
}
