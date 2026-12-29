// ─── ABOUT THE PLACE (GEAR.md, owner approved 12/28/2026) ────────────────────────────────────────────────────────
// The few editors about the place that have no other home: indoors or outside, the destination switch, the place notes, the rain plan.
// Venue's one "About the place" row opens this sheet, whether or not a place is named. Nothing here owns a write: the shell hands each down.
import { Glyph } from './glyphs.jsx';
import { RAIN_LABEL } from '@app/lib/sectionDirectory';
import './space-sheet.css';

export default function AboutPlace({ rows, renderEditor, openKey, onRow, indoorOutdoor, onIndoorOutdoor, guess, onGuess, destination, onDestination, rain }) {
  return (
    <div className="nsp-about" data-about-place>
      <div className="nsp-item">
        <div className="nsp-row nsp-row-plain nsp-seg-row">
          <span className="nsp-rowtxt"><span className="nsp-name">Indoors or outside</span><span className="nsp-sub">Sets whether a rain backup is on your list</span></span>
          <div className="nsp-seg" role="group" aria-label="Indoors or outside">
            {[['indoor', 'Indoors'], ['outdoor', 'Outside'], ['both', 'Both']].map(([v, label]) => (
              <button key={v} type="button" className="nsp-segkey" data-indoor-outdoor={v} aria-pressed={indoorOutdoor === v} onClick={() => onIndoorOutdoor(v)}>{label}</button>
            ))}
          </div>
        </div>
        {guess ? (
          <div className="nsp-guess" data-outdoors-guess>
            <span className="nsp-sub">Looks like it’s outside — {guess.because}.</span>
            <button type="button" className="nsp-mini" onClick={onGuess}>Yes, outside</button>
          </div>
        ) : null}
      </div>
      <button type="button" className="nsp-row" role="switch" aria-checked={destination.on} data-space-destination onClick={onDestination}>
        <span className="nsp-rowtxt"><span className="nsp-name">Destination event</span><span className="nsp-sub">Guests traveling to a lodging and venue</span></span>
        <span className="nsp-state" data-state={destination.on ? 'set' : 'off'}>{destination.on ? 'Yes' : 'No'}</span>
      </button>
      {rows.map((r) => {
        const open = r.state !== 'handled';
        return (
          <div key={r.key} className="nsp-item" data-place-row={r.key}>
            <button type="button" className="nsp-row" onClick={() => onRow(r)} aria-expanded={openKey === r.key} aria-label={'Add note for ' + r.label}>
              <span className="nsp-rowtxt"><span className="nsp-name">{r.label}</span>{r.detail ? <span className="nsp-sub">{r.detail}</span> : null}</span>
              <span className="nsp-state" data-state={open ? 'open' : 'set'}>{open ? 'Open' : 'Set'}</span>
              <Glyph name="chevron" size={12} className="fstat-chev" />
            </button>
            {openKey === r.key ? renderEditor(r) : null}
          </div>
        );
      })}
      {rain ? (
        <button type="button" className="nsp-row" data-about-rain onClick={rain.go}>
          <span className="nsp-rowtxt"><span className="nsp-name">{RAIN_LABEL}</span></span>
          <span className="nsp-state" data-state={rain.set ? 'set' : 'open'}>{rain.set ? 'Backup set' : 'No backup yet'}</span>
          <Glyph name="chevron" size={12} className="fstat-chev" />
        </button>
      ) : null}
    </div>
  );
}
