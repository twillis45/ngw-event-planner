// ─── THE SURFACE SYSTEM'S PARTS (owner 12/8/2026, depth-look step 1) ─────────
// Key, Well, Tray — the three parts every ?neu=1 screen is built from, so a
// screen never hand-rolls a shadow. Styles live in neu.css, scoped to neu-*
// classes and [data-neu], so the app without the flag is untouched.
import './neu.css';
import { neuKeyClass, wellFill } from './neuMode.js';

/** A raised key. `pressed` = chosen/on (aria-pressed); `lit` = the one next thing. */
export function NeuKey({ pressed, lit, size, children, className, ...rest }) {
  const toggle = typeof pressed === 'boolean';
  return (
    <button type="button" {...rest}
      aria-pressed={toggle ? pressed : undefined}
      className={[neuKeyClass({ pressed: !!pressed, lit: !!lit, size }), className].filter(Boolean).join(' ')}>
      {lit && <span className="neu-led" aria-hidden="true" />}
      {children}
    </button>
  );
}

/** A carved well. With `done`/`total` it fills, left to right; otherwise it holds its children. */
export function NeuWell({ done, total, label, children, className, ...rest }) {
  const fills = total != null;
  const f = fills ? wellFill(done, total) : 0;
  return (
    <div {...rest} className={['neu-well', fills ? 'is-meter' : '', className].filter(Boolean).join(' ')}
      role={fills ? 'meter' : undefined}
      aria-valuemin={fills ? 0 : undefined} aria-valuemax={fills ? total : undefined}
      aria-valuenow={fills ? done : undefined} aria-label={fills ? label : undefined}>
      {fills && <i className="neu-well-fill" style={{ transform: `scaleX(${f})` }} aria-hidden="true" />}
      {children}
    </div>
  );
}

/** A raised tray of keys: a sheet's body, a ⋯ menu. Named for its subject. */
export function NeuTray({ title, children, className, ...rest }) {
  return (
    <section {...rest} className={['neu-tray', className].filter(Boolean).join(' ')} aria-label={title}>
      {title && <h3 className="neu-tray-t">{title}</h3>}
      <div className="neu-tray-keys">{children}</div>
    </section>
  );
}
