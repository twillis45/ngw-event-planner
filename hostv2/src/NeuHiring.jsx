// ─── PEOPLE YOU'RE HIRING, IN THE DEPTH LOOK (owner 12/10/2026, "the whole HR workflow from canvas"; boards HR0–HR4, HR11) ───
// Behind ?neu=1 only (VendorsPartPage decides). Three views of one part page, none of them a new surface:
//   roles    HR1   Who you need: a step-dots strip, one sunken row per playbook role with Hire | DIY, "Helping, not hired",
//                  and the row into the suggestions.
//   focus    HR2–4 the ONE card for the vendor the lit step is about: the deposit owed (hold to mark paid), the details
//                  to send (hold to text), or confirmed. Call | Text | Email, and "Paste their email or text".
//   suggest  HR11  People this kind of event usually needs, for this type.
// Nothing here is new data. Roles are the shell's own buildVendorPlan (`a.vendorPlan`); steps are VENDORS_PART via
// partPathFor; money is the vendor's own fields. The DIY choice is `event.vendorDiy`, written by the shell (`a.setDiy`).
import NeuTip from './NeuTip.jsx';
import { tipKind } from '@app/lib/tips';
import { vendorIsCommitted } from '@app/lib/vendorMoney';
import { NATIONAL_NOTE } from '@app/lib/nationalNote';
import { vendorPhone } from '@app/lib/contactOf';
import { useState } from 'react';
import { clock12 } from '@app/lib/clock';
import { possessive } from '@app/lib/partPaths';
import { vendorKind, rideFrom, timeWordOf } from '@app/lib/vendorKinds';
import { vendorBalance, vendorBalanceAfterDeposit } from '@app/lib/vendorMoney';
import HoldToConfirm from './HoldToConfirm.jsx';
import NeuItemSheet from './NeuItemSheet.jsx';
import { parseVendorReply, isAiProxyConfigured, AI_DOWN } from '@app/lib/aiProxy';
import { classifyReply } from '@app/lib/vendorReplyParse';
import { contactHref } from './ContactLink.jsx';
import { vendorInitials } from '@app/lib/partOwners';
import { isVendorConfirmed } from '@app/lib/workstreams';

const money = (n) => '$' + Math.round(Math.abs(Number(n) || 0)).toLocaleString('en-US');
const chev = <svg className="neu-hr-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;
// "or <alt>": the playbook's own words, first letter down unless it is an acronym ("DJ").
export const orWords = (alt) => { const t = String(alt || '').trim(); if (!t) return ''; return /^(?:[A-Z][a-z]|[AI]\s)/.test(t) ? t[0].toLowerCase() + t.slice(1) : t; };
const clock = (t) => clock12(t) || String(t || '').trim();   // the one clock reader (lib/clock): the digits alone read an arrival of "3:00 PM" as 3:00 AM
const dayWords = (iso) => { try { return new Date(iso + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }).replace(',', ''); } catch { return ''; } };

/** HR1–HR4's strip: one light per step (done green, the lit one blue, the rest carved), the lit step's name, "N of M". */
export function HiringStrip({ path, onOpen, cover = null }) {
  const note = cover ? 'covered' : '';
  const steps = (path && path.steps) || [];
  if (!steps.length) return null;
  const done = steps.filter((st) => st.state === 'done').length;
  const lit = steps.find((st) => st.state === 'now');
  const label = lit ? lit.label : 'All done';
  const inner = (<>
    <span className="neu-hr-dots" aria-hidden="true">{steps.map((st) => <span key={st.k} className={'neu-hr-dot is-' + st.state} />)}</span>
    <span className="neu-hr-step">{label}</span>
    <span className="neu-hr-n">{cover ? cover.covered + ' of ' + cover.roles : done + ' of ' + steps.length}{note && <small className="neu-hr-note" data-hr-diy-note>{note}</small>}</span>
  </>);
  return onOpen
    ? <button type="button" className="neu-hr-strip" data-hr-strip data-hr-open onClick={onOpen} aria-label={label + ', ' + (cover ? cover.covered + ' of ' + cover.roles + ' roles covered' : done + ' of ' + steps.length) + '. Open it'}>{inner}</button>
    : <div className="neu-hr-strip" data-hr-strip role="status" aria-label={label + ', ' + (cover ? cover.covered + ' of ' + cover.roles + ' roles covered' : done + ' of ' + steps.length)}>{inner}</div>;
}

/** HR1: one sunken row per role, with the Hire | DIY switch. */
export function HiringRoles({ rows, extras, helping, said, a, onSuggest, conflicts }) {
  const firstOpen = rows.find((r) => !r.booked && !r.diy);
  return (<>
    {rows.length > 0 && (
      <div className="neu-hr-roles" data-hr-roles>
        {rows.map((r) => {
          const lit = r === firstOpen;
          return (
            <div key={r.category} className={'neu-hr-role' + (lit ? ' is-lit' : '') + (r.booked ? ' is-booked' : '') + (r.diy ? ' is-diy' : '')} data-hr-role={r.category}>
              <span className={'neu-hr-light' + (r.tone ? ' is-' + r.tone : lit ? ' is-now' : '')} aria-hidden="true" />
              <span className="neu-hr-rolename">
                {r.booked || r.named
                  ? <button type="button" className="neu-hr-rolelink" data-hr-card={r.vendorId} onClick={() => a.openVendor(r.vendorId, null)}>{vendorKind(r.category).name || r.category}{chev}</button>
                  : <span className="neu-hr-t">{vendorKind(r.category).name || r.category}</span>}
                <small>{r.sub}</small>
              </span>
              <div className="neu-hr-switch" role="group" aria-label={r.category + ': hire someone or do it yourself'}>
                <button type="button" className="neu-hr-key" data-hr-hire aria-pressed={r.booked}
                  onClick={() => { if (!r.vendorId) a.hireRole(r.category); else a.openVendor(r.vendorId, null); }}>Hire</button>
                <button type="button" className="neu-hr-key" data-hr-diy aria-pressed={r.diy} disabled={r.booked}
                  aria-disabled={r.booked || undefined} onClick={() => (r.named ? a.openVendor(r.vendorId, null) : a.setDiy(r.category, !r.diy))}>DIY</button>
              </div>
            </div>
          );
        })}
      </div>
    )}
    {extras.length > 0 && (<>
      <h2 className="neu-hr-h">Also on your list</h2>
      <div className="neu-hr-roles" data-hr-extras>
        {extras.map((v) => (
          <button key={v.id} type="button" className="neu-hr-role neu-hr-extra" data-hr-card={v.id} onClick={() => a.openVendor(v.id, null)}>
            <span className={'neu-hr-light' + (v.tone ? ' is-' + v.tone : '')} aria-hidden="true" />
            <span className="neu-hr-rolename"><span className="neu-hr-t">{v.label}</span><small>{v.sub}</small></span>
            {chev}
          </button>
        ))}
      </div>
    </>)}
    {conflicts > 0 && (
      <button type="button" className="neu-hr-role neu-hr-extra" data-hr-conflicts onClick={a.vendors}>
        <span className="neu-hr-light is-needs" aria-hidden="true" />
        <span className="neu-hr-rolename"><span className="neu-hr-t">Between your vendors</span><small>{conflicts + (conflicts === 1 ? ' conflict' : ' conflicts')}</small></span>
        {chev}
      </button>
    )}
    {helping.length > 0 && (<>
      <h2 className="neu-hr-h">Helping, not hired</h2>
      <div className="neu-hr-helpers" data-hr-helping>
        {helping.map((v) => {
          const nm = String(v.name || v.category || 'Helper').trim();
          const label = v.name && v.category ? nm + ' · ' + String(v.category).trim() : nm;
          return (
            <button key={v.id} type="button" className="neu-hr-helper" aria-label={label} data-hr-card={v.id} onClick={() => a.openVendor(v.id, null)}>
              <span className="neu-hr-avatar" aria-hidden="true">{vendorInitials(nm)}</span>
              <span className="neu-hr-helpername">{label}</span>
            </button>
          );
        })}
      </div>
    </>)}
    <button type="button" className="neu-hr-more" data-hr-suggest onClick={onSuggest}>People this kind of event usually needs{chev}</button>
  </>);
}

// Call | Text | Email: the phone's own apps, only for what the card really holds. Nothing sends from here.
function Reach({ v, event }) {
  const reach = vendorPhone(event, v);
  const keys = [['Call', contactHref('call', reach)], ['Text', contactHref('text', reach)], ['Email', contactHref('email', v.email)]];
  // A key that is off says why, in words, rather than by fading (round four: the fade read 2.42:1 in light).
  const noPhone = !contactHref('call', reach), noMail = !contactHref('email', v.email);
  const why = noPhone && noMail ? 'Their card has no phone or email yet.' : noPhone ? 'Their card has no phone yet.' : noMail ? 'Their card has no email yet.' : '';
  return (
    <div className="neu-hr-reach" data-hr-reach>
      {keys.map(([k, href]) => (href
        ? <a key={k} className="neu-hr-reachkey" href={href} data-hr-reach-key={k.toLowerCase()}>{k}</a>
        : <span key={k} className="neu-hr-reachkey is-off" aria-disabled="true" data-hr-reach-key={k.toLowerCase()}>{k}</span>))}
      {why && <p className="neu-hr-fine neu-hr-reachwhy" data-hr-reach-why>{why}</p>}
    </div>
  );
}

/** HR2–HR4: the one card for the vendor the lit step is about. `step` is the step key, or 'done'. */
export function HiringFocus({ v, step, row, a, said, onBack, strip, owed, onPaste = null, event = null }) {
  const name = String(v.name || vendorKind(v).name || v.category || 'This vendor').trim();
  const cost = Number(v.cost) || 0;
  const dep = Number(v.depositAmt) || 0;
  const plan = vendorKind(v).card === 'plan';
  const due = plan ? rideFrom(v) : v.arrivalTime;
  const arrives = due ? timeWordOf(v) + ' ' + clock(due) : '';
  const head = (
    <div className="neu-hr-head">
      <span className="neu-hr-tile" aria-hidden="true">{vendorInitials(name)}</span>
      <span className="neu-hr-headtxt"><span className="neu-hr-name">{name}</span><small>{[v.category && v.name ? v.category : '', arrives].filter(Boolean).join(' · ')}</small></span>
    </div>
  );
  const open = (section) => () => a.openVendor(v.id, section || null);
  // Rides home has no one to reach, pay or hear from: one line and the door to its card.
  if (plan) return (<div className="neu-hr-focus" data-hr-focus={v.id} data-hr-focus-step={step}>
    {strip}
    {head}
    <div className="neu-hr-card" data-hr-card-kind="plan">
      <span className="neu-hr-title">{isVendorConfirmed(v) ? 'Rides home are planned' : 'No plan for rides home yet'}</span>
      <button type="button" className="neu-hr-lit" onClick={open(null)}>Open rides home</button>
    </div>
  </div>);
  let card = null;
  if (step === 'paid' && owed) {
    // HR2: the deposit owed, the agreed price and what is left, the playbook's range; the hold marks it paid.
    const left = vendorBalanceAfterDeposit(v);
    const range = row && Number.isFinite(row.estimateLow) && Number.isFinite(row.estimateHigh) ? 'The playbook’s range is ' + money(row.estimateLow) + (row.estimateHigh !== row.estimateLow ? '–' + money(row.estimateHigh).slice(1) : '') + '.' : '';
    // The board (HR2) says "due on the day" where the card holds no date: a balance is paid when they arrive unless the card says otherwise.
    const due = v.payDueDate ? ' due ' + dayWords(v.payDueDate) : ' due on the day';
    const line = [cost > 0 ? 'Agreed ' + money(cost) + (left > 0 ? ' · balance ' + money(left) + due : '') + '.' : '', range].filter(Boolean).join(' ');
    card = (
      <div className="neu-hr-card" data-hr-card-kind="deposit">
        <span className="neu-hr-lbl">Deposit owed</span>
        <span className="neu-hr-fig">{money(dep)}</span>
        {line && <span className="neu-hr-fine">{line}</span>}
        {range && a.vendorPlan && a.vendorPlan.national && <span className="neu-hr-fine" data-national>{NATIONAL_NOTE}</span>}
        <HoldToConfirm label="Hold to mark the deposit paid" hint="Let go to cancel" onConfirm={() => a.markDepositPaid(v.id)} />
      </div>
    );
  } else if (step === 'details') {
    // HR3: the words, then the hold. The hold makes the link; the phone's own Messages sends it.
    const d = (a.detailsFor && a.detailsFor(v.id)) || {};
    const who = d.who || 'them';
    card = (
      <div className="neu-hr-card" data-hr-card-kind="details">
        <span className="neu-hr-title">Send {d.who || name} the details</span>
        {d.preview && (
          <div className="neu-hr-well" data-hr-details-body>
            <span>{d.preview}</span>
            {!d.body && d.linkLine && <span className="neu-hr-linkspot" data-hr-link-spot>{d.linkLine} <em>their link</em></span>}
          </div>
        )}
        {(d.canPolish || d.polished) && !d.sms && !d.mail && (
          <div className="neu-hr-polish" data-hr-polish>
            {d.polished
              ? <button type="button" className="neu-hr-chip" onClick={() => a.undoPolish(v.id)}>↺ Undo polish</button>
              : <button type="button" className="neu-hr-chip" disabled={d.polishing} aria-busy={d.polishing || undefined} onClick={() => a.polishDetails(v.id)}>{d.polishing ? 'Polishing…' : '✨ Polish'}</button>}
            <span className="neu-hr-fine" role="status">{d.polished ? 'Polished — every detail kept. Read it over.' : (d.polishNote || 'Warmer words, same facts.')}</span>
          </div>
        )}
        {d.minting ? <span className="neu-hr-fine" role="status">Making their link…</span>
          : d.signIn ? (<><span className="neu-hr-fine">Their answer comes back to your account, so sign in first. Nothing was sent.</span>
            <button type="button" className="neu-hr-lit" onClick={open(null)}>Open {name}’s card to sign in</button></>)
          : d.error ? (<><span className="neu-hr-fine">Couldn’t make their link. Nothing was shared.</span>
            <button type="button" className="neu-hr-lit" onClick={() => a.sendDetails(v.id)}>Try again</button></>)
          : d.sms || d.mail ? (<>
            <a className="neu-hr-lit" data-hr-send-link href={d.sms || d.mail} onClick={() => a.logContact(v.id, 'host-logged')}>{d.sms ? 'Text ' + who : 'Email ' + who}</a>
            <span className="neu-hr-fine">Their link goes at the end of it. It opens your phone’s own app; you read it first, then send it.</span></>)
          : d.body ? <span className="neu-hr-fine">Add {who === 'them' ? 'their' : possessive(who)} phone or email on their card to send it in one tap.</span>
          : <HoldToConfirm label="Hold to text them" hint="Makes their link, then opens your phone’s Messages · let go to cancel" onConfirm={() => a.sendDetails(v.id)} />}
      </div>
    );
  } else if (step === 'done') {
    // HR4: confirmed. The balance is only said when the vendor's own numbers leave one.
    const left = vendorBalance(v);
    card = (
      <div className="neu-hr-card is-done" data-hr-card-kind="confirmed">
        <span className="neu-hr-donemark" aria-hidden="true" />
        <span className="neu-hr-donetxt"><span className="neu-hr-title">Confirmed for the day.</span>
          {/* HR4: what they said (HR10 keeps it on the card as a note), then the balance, said the way the card holds it. */}
          {String(v.replyNote || '').trim() && <span className="neu-hr-fine" data-hr-replied>They replied: {String(v.replyNote).trim().replace(/\.$/, '')}.</span>}
          {left > 0 && <span className="neu-hr-fine" data-hr-balance>Balance {money(left)}{v.payDueDate ? ' due ' + dayWords(v.payDueDate) : ' on arrival'}.</span>}</span>
      </div>
    );
  } else {
    // Booked, insurance, confirm: the step's own page is the vendor's card, at the right place.
    // A 'paid' step with no deposit owed is the engine's own ask about the balance: said from the vendor's own numbers, at the money.
    const bal = vendorBalance(v);
    const words = step === 'paid' ? ['Pay ' + possessive(name) + ' balance', 'Open ' + possessive(name) + ' card', 'payment'] : step === 'paperwork' ? ['Get ' + possessive(name) + ' insurance', 'Open their paperwork', 'coi']
      : step === 'confirmed' ? ['Waiting for ' + name + ' to confirm', 'Open ' + possessive(name) + ' card', null]
      : [name + ' isn’t booked yet', 'Open ' + possessive(name) + ' card', null];
    card = (
      <div className="neu-hr-card" data-hr-card-kind={step}>
        <span className="neu-hr-title">{words[0]}</span>
        {step === 'booked' && <span className="neu-hr-fine">Where it stands now: {said(v.status)}.</span>}
        {step === 'paid' && bal > 0 && <span className="neu-hr-fine">{money(bal)} is still to pay.</span>}
        <button type="button" className="neu-hr-lit" onClick={open(words[2])}>{words[1]}</button>
      </div>
    );
  }
  return (<div className="neu-hr-focus" data-hr-focus={v.id} data-hr-focus-step={step}>
    {strip}
    {head}
    <Reach v={v} event={event} />
    {card}
    {event && tipKind(v) === 'hire' && vendorIsCommitted(v) && <NeuTip key={v.id} v={v} event={event} write={a.writeVendor} />}
    {step === 'done'
      ? (v.arrivalTime ? <button type="button" className="neu-hr-link" data-hr-day onClick={a.openDay}>On the day: they show up on your dial</button> : null)
      : <button type="button" className="neu-hr-link" data-hr-paste onClick={() => (onPaste ? onPaste(v.id) : a.pasteReply(v.id))}>Paste their email or text</button>}
  </div>);
}

/** HR11: the roles this kind of event usually needs. A role already covered says who is on it. */
export function HiringSuggest({ rows, type, a, onBack }) {
  return (<>
    <div className="parthero" data-part-hero><p className="lbl">People this kind of event usually needs</p><p className="fig" role="heading" aria-level={2}>For a {type}</p></div>
    <div className="neu-hr-sugg" data-hr-suggest-list>
      {rows.map((r) => (
        <div key={r.category} className={'neu-hr-sugrow' + (r.filled ? ' is-filled' : '')} data-hr-sugg={r.category}>
          {r.filled && <span className="neu-hr-light is-ok" aria-hidden="true" />}
          <span className="neu-hr-rolename"><span className="neu-hr-t">{r.category}</span><small>{r.line}</small></span>
          {!r.filled && <button type="button" className="neu-hr-add" data-hr-add onClick={() => a.hireRole(r.category)}>Add</button>}
        </div>
      ))}
    </div>
    {a.vendorPlan && a.vendorPlan.pairNote && <p className="neu-hr-foot" data-pair-note>{a.vendorPlan.pairNote}</p>}
    {a.vendorPlan && a.vendorPlan.national && rows.some((r) => /about \$/.test(r.line)) && <p className="neu-hr-foot" data-national>{NATIONAL_NOTE}</p>}
    <p className="neu-hr-foot">From the {type} playbook. Prices follow your market — ⋯ Which market you’re in.</p>
  </>);
}

// ─── HR10: paste their email or text ────────────────────────────────────────────────────────────────────────
// A sheet over the hiring page: the message in a carved well, then what it says against the card, one row each
// ("matches your card" green, what is new goes on the card, a different figure says what the card held), and the one lit key,
// "They confirmed the details". Reading is the server's (parseVendorReply, an account); nothing is written until that key,
// and only the lines whose quote is in what was pasted. The key writes through the card's own writer (a.writeVendor).
const SAID_SUB = { match: 'matches your card', new: 'goes on the card', note: 'goes on the card as a note' };
export function NeuPasteReply({ v, a, onClose }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [rows, setRows] = useState(null);
  const name = String(v.name || vendorKind(v).name || v.category || 'them').trim();
  const configured = isAiProxyConfigured();
  const needsSignIn = configured && a.replyNeedsSignIn;
  const read = async () => {
    if (busy || !text.trim()) return;
    setBusy(true); setErr(''); setRows(null);
    try {
      const data = await parseVendorReply(text, { vendorName: v.name, vendorCategory: v.category, eventName: a.replyEventName });
      setRows(classifyReply(data.fields, v, text).filter((r) => r.evidenceVerified));
    } catch (e) {
      const m = (e && e.message) || '';
      setErr(/sign in/i.test(m) ? 'Sign in to have it read the message. Nothing was saved, and what you pasted is still here.' : (m || AI_DOWN));
    } finally { setBusy(false); }
  };
  const confirm = () => {
    const patch = { reconfirmed72: true };
    (rows || []).forEach((r) => { if (r.state !== 'match') patch[r.field] = r.proposed; });
    a.writeVendor(v.id, patch, 'Marked ' + name + ' confirmed. What they said is on their card.');
    onClose();
  };
  return (
    <NeuItemSheet title="Paste their email or text" doneLabel="Cancel" onClose={onClose}>
      <div className="neu-hr-paste" data-hr-paste-sheet>
        {!configured ? <p className="neu-hr-fine" data-hr-paste-off>Reading a message isn’t turned on here. Nothing was saved.</p>
          : needsSignIn ? (<>
            <p className="neu-hr-fine" data-hr-paste-signin>Sign in to have it read the message. It pulls out times, counts and payment for you to check. Nothing is saved until you say so.</p>
            <button type="button" className="neu-hr-lit" onClick={() => { onClose(); a.signIn(); }}>Sign in</button></>)
          : (<>
            <textarea className="neu-hr-well neu-hr-textarea" data-hr-paste-text rows={5} aria-label={'Paste what ' + name + ' wrote'} placeholder="Paste what they wrote" value={text}
              onChange={(e) => { setText(e.target.value); if (rows) setRows(null); }} />
            {err && <p className="neu-hr-fine" role="alert" data-hr-paste-err>{err}</p>}
            {rows === null && <button type="button" className="neu-hr-lit" data-hr-paste-read disabled={busy || !text.trim()} aria-busy={busy || undefined} onClick={read}>{busy ? 'Reading…' : 'Read what they said'}</button>}
            {rows !== null && (<>
              <span className="neu-hr-lbl">What they said</span>
              {rows.length === 0 ? <p className="neu-hr-fine" data-hr-said-none>Nothing in it the card can use.</p> : (
                <div className="neu-hr-said" data-hr-said>
                  {rows.map((r) => (
                    <div key={r.key} className="neu-hr-sugrow" data-hr-said-row={r.key} data-state={r.state}>
                      <span className={'neu-hr-light' + (r.state === 'match' ? ' is-ok' : r.state === 'differs' ? ' is-needs' : '')} aria-hidden="true" />
                      <span className="neu-hr-rolename"><span className="neu-hr-t">{r.text}</span><small>{r.state === 'differs' ? 'was ' + r.was + ' on your card; goes on the card instead' : SAID_SUB[r.state]}</small></span>
                    </div>
                  ))}
                </div>
              )}
              <button type="button" className="neu-hr-lit" data-hr-paste-confirm onClick={confirm}>They confirmed the details</button>
            </>)}
          </>)}
      </div>
    </NeuItemSheet>
  );
}
