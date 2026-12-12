// ─── TWO PANES ON A WIDE SCREEN (?neu=1; canvas BX boards at 1440x900 and 1180x820, owner 12/12/2026) ───────────
// "Parity is not name only": a wide screen is not the phone stretched. The canvas's BX boards put a flow's two screens
// side by side, each on its own plate, so one tap on the left changes the right and nothing opens over anything.
// This file is the one place that says WHEN a screen is wide (the token size.bxMin, the same 1024 the shell's three
// columns start at) and WHAT a pane is; the flows (After, Calls, Checklist, Guests) only fill them. Everything it draws is
// sized in neu-vp-bxa.css from neuTokens.json.
import { useEffect, useState } from 'react';
import TOK from './neuTokens.json';

const QUERY = '(min-width: ' + TOK.size.bxMin + 'px)';
const read = () => { try { return window.matchMedia(QUERY).matches; } catch { return false; } };

/** True from the token's width up. One media query, one place; the flows never name a number of their own. */
export function useBx() {
  const [wide, setWide] = useState(read);
  useEffect(() => {
    let mq; try { mq = window.matchMedia(QUERY); } catch { return undefined; }
    const on = () => setWide(mq.matches);
    on();
    mq.addEventListener ? mq.addEventListener('change', on) : mq.addListener(on);
    return () => (mq.removeEventListener ? mq.removeEventListener('change', on) : mq.removeListener(on));
  }, []);
  return wide;
}

/** The two plates, side by side. */
export function BxPair({ children, ...rest }) {
  return <div className="neu-bx" data-bx {...rest}>{children}</div>;
}

/** One plate: an optional eyebrow and figure (the canvas's "Calls to make / 6 open"), then whatever the flow puts in it. */
export function BxPane({ eyebrow, figure, label, children, ...rest }) {
  return (
    <section className="neu-bxp" aria-label={label || eyebrow || undefined} {...rest}>
      {eyebrow || figure ? (
        <div className="neu-bxp-head">
          {eyebrow ? <span className="neu-bxp-eyebrow">{eyebrow}</span> : null}
          {figure ? <span className="neu-bxp-figure">{figure}</span> : null}
        </div>
      ) : null}
      {children}
    </section>
  );
}
