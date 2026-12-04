// RULES (owner-approved invite renders, frame 7a, 12/4/2026). Pushed from Your
// invite's Rules row. One row per rule with its answer (lib/inviteRules, the one
// list), the reply-by date included: it moved here from the design page, so each
// rule has one home. A row opens its picker; a pick saves through the shared
// edit and closes it (a registry or older gift note stays open for its detail). The reply-by date keeps its own check (lib/guestEdits
// replyByProblem). This page has no lit button: a tap picks.
import { useState } from 'react';
import { INVITE_RULES, ruleAnswer, ruleChoices } from '@app/lib/inviteRules';
import { replyByEdit, clearReplyByEdit, replyByProblem, giftDetailEdit, GIFT_DETAIL } from '@app/lib/guestEdits';
import Sheet from './Sheet.jsx';

const chev = <svg className="gk-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;

function Picker({ label, onDone, children }) {
  return (
    <Sheet label={label} onDone={onDone}>
      <div className="grabber" aria-hidden="true" />
      <div className="sheethead"><h2>{label}</h2><button className="link" onClick={onDone}>Done</button></div>
      <div className="sendbody">{children}</div>
    </Sheet>
  );
}

export default function InviteRulesPage({ ev, save, nav, status }) {
  const [open, setOpen] = useState(null);
  const [problem, setProblem] = useState('');
  const rule = INVITE_RULES.find((r) => r.key === open);
  const replyBy = String(ev.rsvpDeadline || '').trim().slice(0, 10);
  const gift = (ev.giftWish && ev.giftWish.mode) || null;
  const pickReplyBy = (iso) => {
    if (!iso) return;
    const why = replyByProblem(ev, iso);
    setProblem(why || '');
    if (!why) save(replyByEdit(iso));
  };
  const close = () => { setOpen(null); setProblem(''); };

  return (<>
    <main className="view" data-view="invite-rules">
      {nav}
      {status}
      <div className="grp" data-rules>
        {INVITE_RULES.map((r) => (
          <button key={r.key} className="row gk-go" data-rule={r.key} onClick={() => setOpen(r.key)}>
            <span className="nm">{r.label}</span><span className="val">{ruleAnswer(ev, r.key)}</span>{chev}
          </button>
        ))}
      </div>
      <p className="fine">The reply page follows these. Tap one to change it.</p>
    </main>
    {rule && rule.key !== 'reply' && (
      <Picker label={rule.label} onDone={close}>
        <div className="grp" role="radiogroup" aria-label={rule.label}>
          {ruleChoices(ev, rule.key).map((c) => (
            <button key={c.label} className="row choice" role="radio" aria-checked={c.on} data-choice={c.label}
              onClick={() => { const ed = c.edit(); if (!c.on) save(ed); const mode = ed.patch.giftWish && ed.patch.giftWish.mode; if (rule.key !== 'gift' || !mode || mode === 'no_gifts') close(); }}>
              <span className="radio" aria-hidden="true" /><span className="nm">{c.label}</span>
            </button>
          ))}
        </div>
        {rule.key === 'gift' && gift && gift !== 'no_gifts' && (
          <input key={gift} className="gk-field" aria-label={gift === 'registry' ? 'Registry link' : 'Gift note detail'} placeholder={GIFT_DETAIL[gift] || ''} defaultValue={(ev.giftWish && ev.giftWish.detail) || ''}
            onBlur={(e) => { if (e.target.value !== ((ev.giftWish && ev.giftWish.detail) || '')) save(giftDetailEdit(ev, e.target.value.trim())); }} />
        )}
      </Picker>
    )}
    {rule && rule.key === 'reply' && (
      <Picker label="Replies by" onDone={close}>
        <div className="addrow" data-reply-by>
          <input className="gk-field" type="date" aria-label="Replies by" value={replyBy} max={String(ev.date || '').slice(0, 10) || undefined}
            onChange={(e) => pickReplyBy(e.target.value)} />
          {replyBy && <button className="link" data-reply-by-clear onClick={() => { setProblem(''); save(clearReplyByEdit()); }}>Take it off</button>}
        </div>
        {problem ? <p className="fine warn" data-reply-by-problem>{problem}</p>
          : <p className="fine">{replyBy ? 'Your invite asks for replies by then, and the nudges read it.' : 'No reply-by date shows on your invite until you set one.'}</p>}
      </Picker>
    )}
  </>);
}
