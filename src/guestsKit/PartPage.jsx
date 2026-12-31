// A PAGE FOR EACH PLAN PART (owner, 11/29/2026: "Use your recommendations to
// finish the development"; UX_12 direction E; renders
// https://claude.ai/artifact/FgRvZoqgSx56wfua5etj1m). The Guests page's shape,
// for any part declared to the shared engine (lib/partPath):
//   - the part's questions, one at a time, until each is answered;
//   - then "<part>, start to finish": each step with its state and value;
//   - one bottom button that always says the next thing.
// The lit step and the button come from one source (the path's `action`).
// What the page shows around the path (a line above it, rows below it, the ⋯
// sheet's rows) is the part's own and is passed in; the page owns the layout.
import { Fragment, useEffect, useRef, useState } from 'react';
import Sheet from './Sheet.jsx';
import { haptic } from '../lib/feedback';

// Which parts' paths are open, for this visit: a card opened from the list
// and closed again comes back to the list as it was left.
const openPaths = new Set();
const chev = <svg className="gk-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;

/** A list of rows that each go somewhere: [{ key, label, sub, val, warn, go, href }]. */
export function PartRows({ rows, data }) {
  const shown = (rows || []).filter(Boolean);
  if (!shown.length) return null;
  return (
    <div className="grp" data-part-rows={data || undefined}>
      {shown.map((r) => {
        const inner = (<>
          <span className="nm">{r.label}{r.sub && <small>{r.sub}</small>}</span>
          {r.val && <span className={'val' + (r.warn ? ' warn' : r.tone ? ' ' + r.tone : '')}>{r.val}</span>}
          {(r.go || r.href) && chev}
        </>);
        // `wrap` puts a gesture around one row (What to bring's swipe to Skip); `cls` marks its state.
        const cls = r.cls ? ' ' + r.cls : '';
        if (r.wrap) return <Fragment key={r.key}>{r.wrap(r.go ? <button className={'row gk-go' + cls} data-row={r.key} onClick={r.go}>{inner}</button> : <div className={'row' + cls} data-row={r.key}>{inner}</div>)}</Fragment>;
        if (r.href) return <a key={r.key} className="row gk-go" data-row={r.key} href={r.href} target="_blank" rel="noopener noreferrer">{inner}</a>;
        return r.go
          ? <button key={r.key} className={'row gk-go' + cls} data-row={r.key} onClick={r.go}>{inner}</button>
          : <div key={r.key} className="row" data-row={r.key}>{inner}</div>;
      })}
    </div>
  );
}

/** A question answered by picking one row (UX_12 §6: rows with a radio). */
export function ChoiceQuestion({ q, options, why, fine }) {
  return (<>
    <h2 className="gk-q">{q}</h2>
    <div className="grp" role="radiogroup" aria-label={q}>
      {options.map((o) => (
        <button key={o.label} className={'row choice' + (o.pick ? ' pick' : '')} role="radio" aria-checked={!!o.on} data-choice={o.label} data-our-pick={o.pick || undefined} onClick={o.onPick}>
          <span className="radio" aria-hidden="true" /><span className="nm">{o.label}{o.sub && <small>{o.sub}</small>}</span>
          {o.pick && <span className="ourpick">Our pick</span>}
        </button>
      ))}
    </div>
    {why && <p className="fine" data-engine-why>{why}</p>}
    {fine && <p className="fine">{fine}</p>}
  </>);
}

/**
 * What the engine says about this part (owner, 11/29/2026: "don't lose the
 * application or engine recommended"): our pick with its reason for the lit
 * step, then the rest of its steps in order with their reasons, then the risks
 * worth a plan. Read from the board's own queue (HostShellV2 engineFor).
 * The pick is shown, not chosen here (the page's button takes it), so it is a
 * note with a filled dot, not a radio: aria-checked is not allowed on a note
 * (axe aria-allowed-attr, critical, live audit W7 12/3/2026); data-picked draws the dot.
 */
export function EngineBlock({ engine, path = null }) {
  if (!engine) return null;
  const { then = [], risks = [] } = engine;
  // A DONE STEP HAS NO ASK (owner's phone 12/11/2026 6:09: "Buy beer · 2 days late" under a list
  // reading 10 of 10 bought). The board's lead is dropped when the page's own path says its step
  // is done, by the same rule partPath keeps: a step's own count outranks a stale board row.
  const leadStep = engine.lead && path && Array.isArray(path.steps) ? path.steps.find((x) => x && x.k === engine.lead.step) : null;
  const lead = leadStep && leadStep.state === 'done' ? null : engine.lead;
  return (<>
    {lead && (lead.pick || lead.reason) && (
      <div className="gk-card enginepick" data-engine-pick data-engine-step={lead.step}>
        {lead.pick ? (<>
          <h3 className="lbl">{lead.ask || lead.title}</h3>
          <div className="grp"><div className="row choice pick" data-picked role="note"><span className="radio" aria-hidden="true" /><span className="nm">{lead.pick}</span><span className="ourpick">Our pick</span></div></div>
          {lead.pickWhy && <p className="fine" data-engine-why>{lead.pickWhy}</p>}
          {lead.reason && <p className="fine" data-engine-reason>{lead.reason}</p>}
        </>) : <p className="fine" data-engine-reason><b>{lead.title}</b>{lead.reason ? ' · ' + lead.reason : ''}</p>}
      </div>
    )}
    {then.length > 0 && <><h2 className="psh">Then, in order</h2>
      <PartRows data="then" rows={then.map((t, i) => ({ key: 'then-' + i, label: t.title, sub: t.reason, go: t.go }))} /></>}
    {risks.length > 0 && <><h2 className="psh">Worth having a plan for</h2>
      <PartRows data="risks" rows={risks.map((t, i) => ({ key: 'risk-' + i, label: t.title, sub: t.reason, go: t.go }))} /></>}
  </>);
}

/**
 * @param {object} p
 * @param {string} p.part        the part's key ('food' | 'venue' | 'money'), for tests and styles
 * @param {Function} p.nav       (acts) => the navbar and large title, as GuestsKitV2 builds it
 * @param {string} p.sub         the subtitle under the title
 * @param {*} p.status           the shell's saved line with its Undo
 * @param {string|null} p.question  the question being asked (its key), or null
 * @param {*} p.questionEl       the question's card
 * @param {object} p.questionAction  the question's button ({ label, go }), naming the engine's pick
 * @param {object} p.hero         the page's one large headline ({ label, figure, tone }), under the title (UX_12 §4)
 * @param {*} p.guide            the one sentence under the headline (what it means, where it comes from)
 * @param {*} p.lead             the guide, under its older name
 * @param {string} p.heading     "Your food, start to finish"
 * @param {object} p.path        partPath's { steps, current, action }
 * @param {object} p.tap         step key → what tapping the step opens
 * @param {object} p.go          action kind → what the bottom button does
 * @param {*} p.after            the page's own content, above the folded path
 * @param {string} p.moreTitle   the ⋯ sheet's title
 * @param {Array} p.more         the ⋯ sheet's groups of rows: [[row, …], …]
 * @param {boolean} p.hideEmptyPath  no fold when no step applies yet (opt-in; After's preview)
 * @param {boolean} p.actionOff  a docked card holds the step's action, so the page shows none
 * @param {*} p.kicker       a line between the Back link and the large title (the depth look's lights)
 * @param {boolean} p.hidePath  no Start to finish fold: the page's own lights carry it (the depth look's Date & time)
 */
/** The page's first plate (the column rule, neu-panel-top.css): the headline and what stands with it, in one box.
 *  Off the side-rail stage the box draws nothing (display:contents). */
const Plate = ({ on, children }) => (on ? <div className="neu-col-first">{children}</div> : <>{children}</>);

export default function PartPage({ part, nav, sub, status, question, questionEl, questionAction, hero, guide, lead, heading, path, tap = {}, go = {}, after, plate = false, plateExtra, moreTitle, more, pathAside = false, pathInline = false, hideEmptyPath = false, actionOff = false, kicker = null, hidePath = false }) {
  const [sheet, setSheet] = useState(false);
  const [pathOpen, setPathOpenState] = useState(() => openPaths.has(part));
  const setPathOpen = (fn) => setPathOpenState((o) => { const n = fn(o); if (n) openPaths.add(part); else openPaths.delete(part); return n; });
  const groups = (more || []).map((g) => (g || []).filter(Boolean)).filter((g) => g.length);
  // ⋯ stays while the page asks its question (ruling, 12/2/2026): a question
  // must not wall the host off from the rest of the part. It is the same quiet
  // header button as on a page without one; the answer stays the lit action.
  const acts = groups.length > 0 && (
    <span className="pageacts"><button className="ic" aria-label="More" title="More about this page" onClick={() => setSheet(true)}>⋯</button></span>
  );
  // A question's own button names the engine's pick ("Go with potluck"); the
  // path's button is the lit step's, the engine's when it leads.
  // ONE ACTION PER SCREEN (live check of #393, 12/1/2026): while a step card
  // is docked beside the page, the card owns the step's action and the page
  // does not repeat it (`actionOff`, PartsKitV2).
  const action = actionOff ? null : question ? (questionAction || null)
    : path.action && go[path.action.kind] ? { label: path.action.label, go: go[path.action.kind], kind: path.action.kind } : null;
  // THE TICK DRAWS ITSELF (canvas FL1, motion.dur.tickDraw 280; haptic.tick [8,40,8]): only a step that turned
  // done while this page was open, never the ticks already there when it opened (one move, at the change).
  const seen = useRef(null);
  const nowStates = Object.fromEntries(((path && path.steps) || []).map((st) => [st.k, st.state]));
  const justDone = seen.current ? Object.keys(nowStates).filter((k) => nowStates[k] === 'done' && seen.current[k] && seen.current[k] !== 'done') : [];
  useEffect(() => {
    if (justDone.length) { haptic('tick'); }
    seen.current = nowStates;
  });   // eslint-disable-line react-hooks/exhaustive-deps
  const stepRow = (st) => {
    const inner = (<>
      <span className={'mark s-' + st.state + (justDone.includes(st.k) ? ' just-done' : '')} aria-hidden="true">{st.state === 'done' ? '✓' : ''}</span>
      <span className="nm">{st.label}{st.sub && <small>{st.sub}</small>}</span>
      {st.val && <span className={'val' + (st.state === 'now' ? ' next' : '')}>{st.val}</span>}
    </>);
    const a = { key: st.k, 'data-step': st.k, 'data-state': st.state, 'data-late': st.late ? '' : undefined, 'aria-current': st.state === 'now' ? 'step' : undefined };
    return tap[st.k] ? <button className={'row gk-go step s-' + st.state} {...a} onClick={tap[st.k]}>{inner}{chev}</button>
      : <div className={'row step s-' + st.state} {...a}>{inner}</div>;
  };
  // Every row in the ⋯ sheet closes it first, so what it opens is on top.
  const close = (r) => (r.go ? { ...r, go: () => { setSheet(false); r.go(); } } : r);
  const body = (<>
    <main className="view" data-view={part}>
      {nav(acts, kicker)}
      <section className={'partpage' + (pathAside && !question ? ' with-aside' : '')} data-part={part}>
        {/* THE HYBRID PAGE (owner, 11/30/2026: "go with the hybrid for all
            five pages"; the old sheets read less busy). One strong headline and
            one sentence, then the page's own content, then the path folded to a
            single row that opens in place. The lit button is unchanged: it is
            still the path's lit step (or the engine's), so nothing is lost by
            folding the list. The subtitle stays only where there is no headline. */}
        {sub && !hero && <p className="sub">{sub}</p>}
        {status}
        {question ? <Plate on={plate}><div className="gk-card" data-question={question}>{questionEl}</div></Plate> : (<>
          <Plate on={plate}>
          {/* THE STRONG HERO HEADLINE (owner, 11/29/2026; UX_12 §4): one large
              figure at the top, the way the old sheet's hero said "Booked so
              far · 1 of 2". One per screen. */}
          {hero && (
            <div className="parthero" data-part-hero>
              {hero.label && <p className="lbl">{hero.label}</p>}
              <p className={'fig' + (hero.tone === 'warn' ? ' warn' : '')} data-neu-done={hero.done ? '' : undefined} role="heading" aria-level={2}>{hero.figure}</p>
              {hero.note && <p className="lbl">{hero.note}</p>}
              {hero.basis && <p className="lbl" data-money-basis>{hero.basis}</p>}
            </div>
          )}
          {/* The one sentence under it: what the figure means and where it comes from. */}
          {(guide || lead) && <div className="guide" data-part-guide>{guide || lead}</div>}
          {plateExtra}
          </Plate>
          {after}
          {/* THE PATH IS ITS OWN COLUMN FROM 1440 (owner, 11/30/2026: "Yes", on
              the renders): beside a one-column page it stands open and headed,
              so the wide screen is not an empty band; no fold row there. */}
          {/* A page whose content IS its path (the checklist's phases; owner,
              12/1/2026) shows Start to finish open in place: one list. */}
          {/* A page with no step that applies yet (After before the day; opt-in)
              shows no "0 of 0 done" fold. */}
          {hidePath || (hideEmptyPath && !path.steps.length) ? null : pathInline ? (<>
            <h2 className="psh">Start to finish</h2>
            <div className="grp path" data-path aria-label={heading}>{path.steps.map(stepRow)}</div>
          </>) : pathAside ? (
            <aside className="pathside" data-path-aside aria-label={heading}>
              <h2 className="psh">Start to finish</h2>
              <div className="grp path" data-path>{path.steps.map(stepRow)}</div>
            </aside>
          ) : (() => {
            // A FOLD WHOSE COUNT IS COMPLETE IS A DONE ROW (owner notes, 12/5/2026,
            // D1): "All settled" sat over a plain "Start to finish · 2 of 2 done"
            // while the steps inside showed ✓. The fold takes the done step's own
            // look (the ✓ mark, s-done; kit.css .step), not a look of its own.
            const doneN = path.steps.filter((x) => x.state === 'done').length;
            const foldDone = path.steps.length > 0 && doneN === path.steps.length;
            return (<>
          <div className="grp" data-path-fold>
            <button className={'row gk-go' + (foldDone ? ' step s-done' : '')} data-state={foldDone ? 'done' : undefined} aria-expanded={pathOpen} aria-label={heading} onClick={(e) => {
              const opening = !pathOpen; setPathOpen(() => opening); // setPathOpen takes an updater, never a value (a value crashed every part page's Start to finish, 12/10)
              // Opened below the fold, the steps are brought into view (owner 12/10: "if extending goes beyond scroll, need to take user").
              if (opening) { const btn = e.currentTarget; setTimeout(() => { try { const list = btn.closest('[data-path-fold]').nextElementSibling; if (list) list.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch { /* fine */ } }, 80); }
            }}>
              {foldDone && <span className="mark s-done" aria-hidden="true">✓</span>}
              <span className="nm">Start to finish</span>
              <span className="val">{doneN} of {path.steps.length} done</span>{chev}
            </button>
          </div>
          {pathOpen && <div className="grp path" data-path aria-label={heading}>{path.steps.map(stepRow)}</div>}
          </>);
          })()}
        </>)}
        {sheet && (
          <Sheet label={moreTitle} onDone={() => setSheet(false)}>
            <div className="grabber" aria-hidden="true" />
            <div className="sheethead"><h2>{moreTitle}</h2><button className="link" onClick={() => setSheet(false)}>Done</button></div>
            <div className="partmore" data-more={part}>
              {groups.map((g, i) => <PartRows key={i} rows={g.map(close)} />)}
            </div>
          </Sheet>
        )}
      </section>
    </main>
    {action && <div className="action"><button className="primary" data-part-action={action.kind || 'question'} onClick={action.go}>{action.label}</button></div>}
  </>);
  // On iPad the frame (PartsKitV2) is one pane whose main button sits in the
  // pane's bar (UX_13 §2): the same markup, placed by the kit's tablet rules.
  return body;
}
