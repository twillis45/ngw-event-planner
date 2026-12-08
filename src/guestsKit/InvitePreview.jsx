// THE PAGE THEY OPEN, framed (owner, 11/26/2026: "start the invite preview"):
// the guest's own invite page in preview mode (hostv2/src/main.jsx,
// ?invite-preview). One frame for Your invite and its design page. A saved
// change gives the frame a new key, so it reloads.
import { useEffect, useMemo, useRef, useState } from 'react';
import { useKitHost } from './kitHost.js';
import { sameLook } from '@app/lib/inviteLooks';

// THE PLAN THAT IS OPEN, HANDED TO THE FRAME (owner screenshot, 12/2/2026):
// the frame used to look the plan up again in the list of plans created in
// this browser, so a plan that came from her account, a sync or the samples
// read "That plan isn’t saved in this browser" while it sat open in front of
// her. The page that frames it now leaves the open plan where the frame (same
// origin) reads it: window.__ngwInvitePreviewPlans[id]. hostv2/src/main.jsx.
const handToTheFrame = (ev) => {
  try {
    if (typeof window === 'undefined' || !ev || ev.id == null) return;
    (window.__ngwInvitePreviewPlans = window.__ngwInvitePreviewPlans || {})[String(ev.id)] = ev;
  } catch { /* the frame falls back to the saved list */ }
};
// A look she is trying on (the Looks deck), handed over under its own id, so
// the saved plan's frame never shows a look she has not used.
const TRYING = '~look';
const handTryOnToTheFrame = (ev) => {
  try {
    if (typeof window === 'undefined' || !ev || ev.id == null) return;
    (window.__ngwInvitePreviewPlans = window.__ngwInvitePreviewPlans || {})[String(ev.id) + TRYING] = ev;
  } catch { /* the frame shows the saved plan instead */ }
};

// note, onTap (Your invite, owner-approved renders frame 1, 12/4/2026): the
// caption says what tapping does, and a tap on the frame opens its design.
// look (the Looks deck, renders frame r2-1, 12/4/2026): the page wearing a look
// she is trying, not yet saved. It is handed over under its own id ("<id>~look"),
// so the saved plan's own frame never shows a look she has not used. bare: the
// frame alone, with no caption under it.
// fit (THE WHOLE INVITE WHILE SHE DESIGNS IT, owner-approved renders 12/5/2026):
// the guest's page drawn at a phone's width (GUEST_WIDTH) and its full height,
// then scaled down to the room it is given, never above 100%, so the whole
// invite shows and a change shows with it. fit() returns that room,
// { height, width } in px; onFit hears the card's size on screen. A saved change
// re-keys the frame, and the new page is measured as it draws.
export const GUEST_WIDTH = 390;
export default function InvitePreview({ ev, height, note, onTap, look, bare, fit, onFit }) {
  const host = useKitHost();
  // Her own look is the page guests open now, so it is framed as itself.
  const trying = look !== undefined && ev && ev.id != null && !sameLook(look, ev.inviteStyle);
  const shown = useMemo(() => (trying ? { ...ev, inviteStyle: look } : ev), [ev, look, trying]);
  const frameId = trying ? String(ev.id) + TRYING : ev.id;
  // Before the frame is drawn, so its first read finds it; a saved change
  // re-keys the frame and it reads the new plan.
  if (trying) handTryOnToTheFrame(shown); else handToTheFrame(ev);
  const [full, setFull] = useState(false);
  const key = useMemo(() => { try { return JSON.stringify(shown); } catch { return String(Math.random()); } }, [shown]);
  const frameRef = useRef(null);
  const [box, setBox] = useState(null);   // { h: the page's own height, s: its scale }
  const fitRef = useRef(fit); fitRef.current = fit;
  const onFitRef = useRef(onFit); onFitRef.current = onFit;
  useEffect(() => {
    if (!fitRef.current) return undefined;
    const ifr = frameRef.current && frameRef.current.querySelector('iframe');
    if (!ifr) return undefined;
    let raf = 0; let ro = null;
    const measure = () => {
      const d = ifr.contentDocument;
      const root = d && d.getElementById('root');
      if (!root || !d.querySelector('.inv2-sheet') || !fitRef.current) return;
      const h = Math.ceil(root.getBoundingClientRect().height);
      if (!h) return;
      const room = fitRef.current(frameRef.current);
      if (!room) return;
      const sc = Math.max(0.1, Math.min(1, room.height / h, room.width / GUEST_WIDTH));
      setBox((b) => (b && b.h === h && Math.abs(b.s - sc) < 0.002 ? b : { h, s: sc }));
    };
    const soon = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(measure); };
    const watch = () => {
      try {
        if (ro) ro.disconnect();
        const W = ifr.contentWindow; const root = ifr.contentDocument && ifr.contentDocument.getElementById('root');
        if (W && W.ResizeObserver && root) { ro = new W.ResizeObserver(soon); ro.observe(root); }
      } catch { /* measured on load and resize instead */ }
      soon();
    };
    ifr.addEventListener('load', watch);
    window.addEventListener('resize', soon);
    if (ifr.contentDocument && ifr.contentDocument.readyState === 'complete') watch();
    return () => { cancelAnimationFrame(raf); if (ro) ro.disconnect(); ifr.removeEventListener('load', watch); window.removeEventListener('resize', soon); };
  }, [key, !!fit]); // eslint-disable-line react-hooks/exhaustive-deps
  const scaled = fit && box;
  useEffect(() => { if (onFitRef.current) onFitRef.current(scaled ? { width: Math.round(GUEST_WIDTH * box.s), height: Math.round(box.h * box.s) } : null); }, [scaled, box]);
  // Before the first measure the page draws at a phone's width in a short frame.
  const frameStyle = fit
    ? (scaled ? { width: Math.round(GUEST_WIDTH * box.s), height: Math.round(box.h * box.s) } : { height: height || 360 })
    : (height && !full ? { height } : undefined);
  const iframeStyle = fit
    ? { width: GUEST_WIDTH, height: scaled ? box.h : 600, transform: scaled ? `scale(${box.s})` : undefined, transformOrigin: '0 0' }
    : undefined;
  return (<>
    <div ref={frameRef} className="pvframe" data-preview-frame data-full={full ? '1' : '0'} data-fit={fit ? (scaled ? 'whole' : 'measuring') : undefined} style={frameStyle}>
      <iframe key={key} data-invite-preview style={iframeStyle} title={trying ? 'The page guests open, in this look' : 'The page guests open'} loading="lazy"
        src={host && host.previewSrc ? host.previewSrc(frameId) : '../hostv2/?invite-preview=' + encodeURIComponent(frameId)} />
      {onTap && !full && <button className="pvtap" data-preview-tap aria-label="Change how it looks" onClick={onTap} />}
    </div>
    {!bare && <p className="fine" data-preview-note>{note || 'What a guest sees when they tap the link. Nothing is sent from here.'}{' '}
      <button className="link" aria-expanded={full} onClick={() => setFull((f) => !f)}>{full ? 'Show less' : 'See the full invite'}</button>
    </p>}
  </>);
}
