// ─── THE WEATHER ALERT ROW (depth look; owner 12/28/2026 "go": ALERT-fable) ────────────────────────────────────
// One slim row for every weather alert: a drawing in a carved well, the fact in bold, the one thing to know, and the
// whole row taps. Its words are lib/weather weatherAlertWords; its look and motion are neu.css.
import React from 'react';
import { Glyph, weatherGlyph } from './glyphs';
import NEU_TOKENS from './neuTokens.json';

export default function WeatherAlert({ words, glyph, travel, open, onTap, body }) {
  return (
    <div className={'wxpill wxrow' + (words.needs ? ' wx-needs' : '') + (open ? ' open' : '')} data-weather-alert data-wx-travel={travel || undefined}>
      {/* <i> and <strong>, not <span>: the phone header's date line restyles every span in it. */}
      <button type="button" className="wxpill-head" data-wx-key={words.needs ? '' : undefined} onClick={onTap} aria-expanded={words.needs ? undefined : open}>
        <i className="wx-glyph" aria-hidden="true">{weatherGlyph(glyph, { mono: true, size: NEU_TOKENS.size.wxGlyph })}</i>
        <i className="wx-text">
          <strong className="wx-line" aria-live="polite">{words.title}</strong>
          <small className="wx-sub">{words.needs && <i className="neu-light is-needs" aria-hidden="true" />}{words.sub}{words.action && <> · <b data-wx-action>{words.action}</b></>}</small>
        </i>
        <i className="wx-go" aria-hidden="true"><Glyph name="chevron" size={14} /></i>
      </button>
      {open && body()}
    </div>
  );
}
