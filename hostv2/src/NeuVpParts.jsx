// ─── MONEY AND FOOD ON A TABLET AND A LAPTOP (?neu=1; canvas MN-D, MN-IL, FD-D, FD-IL, FD-IP) ─────────────────────────
// The pieces the two part pages are built from past 600px: the next step as one lit key, the path as a carved well of
// steps with their lights, the list with what is still to buy, who is bringing what, and the money well's legend.
// Nothing here owns a fact or a write: every figure and label is handed in from the page's own model (moneyFigures,
// partPath, the food plan), and every tap is one of the page's own doors. Every mark is a Glyph.
import { Glyph } from './glyphs.jsx';
import { stepReading } from '@app/lib/partPath';

const initials = (name) => String(name || '').trim().split(/\s+/).slice(0, 2).map((w) => w.charAt(0).toUpperCase()).join('');

/** The step the path is on, as the page's one lit key: where it sits, what to do, why, and the key itself. */
// `phone` draws the same plate under its own class: the phone page keeps no wide piece (moneyAndFoodOnABigScreen asserts no .neu-vp-step at 390).
export function NeuStepCard({ kicker, title, why, keyLabel, onKey, partAction, children, phone }) {
  return (
    <section className={phone ? 'neu-pl' : 'neu-vp-step'} aria-label="The next step" data-vp-step>
      <p className="neu-vp-kick">{kicker}</p>
      <h2 className="neu-vp-title">{title}</h2>
      {why ? <p className="neu-vp-why" data-step-why>{why}</p> : null}
      {children}
      <button type="button" className="neu-af-cta" data-vp-key data-part-action={partAction || undefined} onClick={onKey}><i className="neu-light is-now" aria-hidden="true" />{keyLabel}</button>
    </section>
  );
}

/** The question the page is asking, on the same plate the step takes: the question as the headline, each answer a key of its own, the engine's pick lit once, inside the plate. */
export function NeuQuestionPlate({ kicker, q, options, why, fine, keyLabel, onKey }) {
  return (
    <section className="neu-vp-step" aria-label="The question" data-vp-step data-fg-question>
      <p className="neu-vp-kick">{kicker}</p>
      <h2 className="neu-vp-title">{q}</h2>
      <div className="neu-fg-answers" role="radiogroup" aria-label={q} data-fg-answers>
        {options.map((o) => (
          <button key={o.label} type="button" className={'neu-fg-answer' + (o.on ? ' is-on' : '')} role="radio" aria-checked={!!o.on} data-choice={o.label} data-our-pick={o.pick || undefined} onClick={o.onPick}>
            <span className="neu-vp-rt"><span className="neu-vp-rn">{o.label}</span>{o.sub ? <small>{o.sub}</small> : null}</span>
            {o.pick ? <span className="neu-fg-pick">Our pick</span> : null}
          </button>
        ))}
      </div>
      {why ? <p className="neu-vp-why" data-engine-why>{why}</p> : null}
      {fine ? <p className="neu-vp-kick">{fine}</p> : null}
      {keyLabel ? <button type="button" className="neu-af-cta" data-vp-key onClick={onKey}><i className="neu-light is-now" aria-hidden="true" />{keyLabel}</button> : null}
    </section>
  );
}

const markOf =(state) => (state === 'done'
  ? <span className="neu-vp-mark is-done"><Glyph name="tick" size={12} /></span>
  : state === 'now' ? <span className="neu-vp-mark"><i className="neu-light is-now" aria-hidden="true" /></span>
    : <span className="neu-vp-mark"><i className="neu-light is-open" aria-hidden="true" /></span>);

/** Start to finish: every step of the path in one carved well, its light first, its word in ink, its count under it. */
export function NeuStartToFinish({ steps, tap, heading, title }) {
  const list = (steps || []).filter(Boolean);
  if (!list.length) return null;
  const done = list.filter((x) => x.state === 'done').length;
  return (
    <section className="neu-vp-path" aria-label={heading} data-vp-path>
      <h2 className="neu-vp-psh">{title || (list.find((x) => x.heading) || {}).heading || 'Start to finish · ' + done + ' of ' + list.length + ' done'}</h2>
      <div className="neu-vp-well" data-path>
        {list.map((st) => {
          const sub = stepReading(st);
          const inner = (<>
            {st.state ? markOf(st.state) : null}
            <span className="neu-vp-rt"><span className={'neu-vp-rn' + (st.state === 'now' ? ' is-now' : '')}>{st.label}</span>{sub ? <small>{sub}</small> : null}</span>
            {tap[st.k] ? <Glyph name="chevron" size={12} className="neu-vp-chev" /> : null}
          </>);
          const a = { 'data-step': st.k, 'data-state': st.state, 'aria-current': st.state === 'now' ? 'step' : undefined };
          return tap[st.k]
            ? <button key={st.k} type="button" className="neu-vp-row" {...a} onClick={tap[st.k]}>{inner}</button>
            : <div key={st.k} className="neu-vp-row" {...a}>{inner}</div>;
        })}
      </div>
    </section>
  );
}

/** The list, by group: how many of each group are bought, and the first few lines still to buy, one tap from the whole list. */
export function NeuListWell({ groups, lines, bought, total, onOpen }) {
  if (!groups.length) return null;
  return (
    <section className="neu-vp-list" aria-label="The list" data-vp-list>
      <h2 className="neu-vp-psh">The list · {bought} of {total} bought</h2>
      <div className="neu-vp-well" data-part-rows="groups">
        {groups.map((g) => (
          <div key={g.key} className="neu-vp-grp">
            <button type="button" className="neu-vp-row neu-vp-grow" data-row={g.key} onClick={onOpen}>
              <span className="neu-vp-rt"><span className="neu-vp-rn">{g.label}</span>{g.sub ? <small>{g.sub}</small> : null}</span>
              <span className="neu-vp-val">{g.val}</span>
              <Glyph name="chevron" size={12} className="neu-vp-chev" />
            </button>
            {(lines[g.key] || []).map((it) => (
              <button key={it.id} type="button" className="neu-vp-row neu-vp-line" data-line={it.id} onClick={onOpen}>
                <span className="neu-vp-box" aria-hidden="true" />
                <span className="neu-vp-rt"><span className="neu-vp-rn">{it.item}</span>{it.sub ? <small>{it.sub}</small> : null}</span>
                {it.price ? <span className="neu-vp-val">{it.price}</span> : null}
              </button>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}

/** Who is bringing what: a token for each friend, the dish beside it; the ones not named yet say so. */
export function NeuBringing({ rows, named, onOpen, own }) {
  if (!rows.length) return own ? <p className="neu-vp-more" data-own-drinks>{own}</p> : null;
  const shown = rows.slice(0, 4);
  return (
    <section className="neu-vp-bring" aria-label="Who’s bringing what" data-vp-bring data-bring-tokens>
      <h2 className="neu-vp-psh">Who’s bringing what · {named} of {rows.length} named</h2>
      <div className="neu-vp-well">
        {shown.map((r) => (
          <button key={r.id} type="button" className="neu-vp-row" data-bring={r.id} onClick={() => onOpen(r.id)}>
            <span className={'neu-vp-tok' + (r.broughtBy ? '' : ' is-open')}>{r.broughtBy ? initials(r.broughtBy) : <Glyph name="ring" size={12} />}</span>
            <span className="neu-vp-rt"><span className="neu-vp-rn">{r.item}</span><small>{r.broughtBy || 'Not named yet'}</small></span>
            <Glyph name="chevron" size={12} className="neu-vp-chev" />
          </button>
        ))}
        {rows.length > shown.length ? <p className="neu-vp-more">and {rows.length - shown.length} more</p> : null}
        {own ? <p className="neu-vp-more" data-own-drinks>{own}</p> : null}
      </div>
    </section>
  );
}

/** The money well's legend: the line (the budget), what the well fills to, each band by name with its figure, and what is spent. */
export function NeuWellLegend({ planned, line, spent, toPay, bands, picked, onPick }) {
  const n = bands.length;
  return (
    <div className="neu-vp-leg" data-money-leg>
      <div className="neu-vp-leg-top">
        <span className="neu-vp-leg-l">The line · your budget</span>
        <b className="neu-vp-leg-v">{planned}</b>
        <span className="neu-vp-leg-l">{line}</span>
      </div>
      <ul className="neu-vp-bands" aria-label="What the well holds">
        {[...bands].reverse().map((b, ri) => {
          const i = n - 1 - ri;
          return (
            <li key={b.label}>
              <button type="button" className={'neu-vp-band' + (picked && picked !== b.label ? ' is-dim' : '')} aria-pressed={picked === b.label} data-leg-band={b.label} title={b.label + ' ' + b.amount} onClick={() => onPick(b.label)}>
                <i className="neu-vp-swatch" style={{ '--k': n > 1 ? i / (n - 1) : 0 }} aria-hidden="true" />
                <span>{b.label}</span><b>{b.amount}</b>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="neu-vp-spent"><i aria-hidden="true" />Spent so far · {spent}{toPay ? <> · {toPay} still to pay</> : null}</p>
    </div>
  );
}

export { initials };
