// ─── THE ☰ MENU: "MENU" (Wave 1 leftovers; owner, 12/1/2026) ────────────────
// The body of the `nav` sheet (its button is labeled Menu, so is its title).
// Flat rows in the sheets' one column, the Your plan look, instead of rows stretched
// across the screen. In the default shell the four stages lead it as rows, the
// one selected look on the stage she is on. ?shell=new drops them: its
// sidebar's four places are on screen, and Create is + New plan in Your plans
// (owner, 12/1/2026). Approved renders:
// https://claude.ai/artifact/JzxnFWZS9CzmmTnh1VdAZS.
import './shellLists.css';
import { Glyph } from './glyphs';

const STAGES = [['create', 'Create'], ['plan', 'Plan'], ['day', 'The Day'], ['after', 'After']];

export default function ShellMenuSheet({
  shellOn, stage, goPhase, eventName, railUp, askLabel,
  onPlans, onSections, onSearch, onAsk, onHelp, onSettings,
  billingLive, passNote, onPass,
}) {
  const row = (label, right, onClick, extra = '') => (
    <button type="button" className={'navrow sl-row' + extra} onClick={onClick}>
      <span className="nr-l">{label}</span>
      <span className="nr-r">{right}<Glyph name="chevron" size={12} className="chev" /></span>
    </button>
  );
  return (
    <div className="sl sl-menu" data-shell-menu>
      {!shellOn && (
        <>
          <h3 className="sl-gt">Where in the event</h3>
          <div className="navseg sl-panel sl-stages" role="group" aria-label="Where in the event">
            {STAGES.map(([s, label]) => (
              <button key={s} type="button" className={'navseg-b' + (stage === s ? ' on' : '') + ' sl-row'} aria-pressed={stage === s} onClick={() => goPhase(s)}>
                {label}
                {stage === s ? <span className="sl-when"><Glyph name="tick" size={12} /> You’re here</span> : <Glyph name="chevron" size={12} className="chev" />}
              </button>
            ))}
          </div>
          <h3 className="sl-gt">This plan</h3>
        </>
      )}
      <div className="navrows sl-panel">
        {row('Your plans', eventName, onPlans)}
        {/* NOT WHEN THE RAIL IS UP (host, 2026-08-21): there the rail already
            lists every section. Below the rail band this is the only way in. */}
        {!railUp && row('Jump to a section', 'vendors · food · guests…', onSections)}
        {row('Search', null, onSearch)}
        {row(askLabel, null, onAsk)}
        {row('Feeling stuck?', null, onHelp)}
        {/* THE PASS, ONE TAP FROM ANY EVENT (owner decision, 11/9/2026), only
            while billing is live; the right side says the truth for this plan. */}
        {billingLive && row('The One-Event Pass', passNote(), onPass, ' nav-pass')}
        {row('You & settings', null, onSettings)}
      </div>
    </div>
  );
}
