// THE PAGE THEY OPEN, framed (owner, 11/26/2026: "start the invite preview"):
// the guest's own invite page in preview mode (hostv2/src/main.jsx,
// ?invite-preview). One frame for Your invite and its design page. A saved
// change gives the frame a new key, so it reloads.
import { useMemo, useState } from 'react';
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
export default function InvitePreview({ ev, height, note, onTap, look, bare }) {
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
  return (<>
    <div className="pvframe" data-preview-frame data-full={full ? '1' : '0'} style={height && !full ? { height } : undefined}>
      <iframe key={key} data-invite-preview title={trying ? 'The page guests open, in this look' : 'The page guests open'} loading="lazy"
        src={host && host.previewSrc ? host.previewSrc(frameId) : '../hostv2/?invite-preview=' + encodeURIComponent(frameId)} />
      {onTap && !full && <button className="pvtap" data-preview-tap aria-label="Change how it looks" onClick={onTap} />}
    </div>
    {!bare && <p className="fine" data-preview-note>{note || 'What a guest sees when they tap the link. Nothing is sent from here.'}{' '}
      <button className="link" aria-expanded={full} onClick={() => setFull((f) => !f)}>{full ? 'Show less' : 'See the full invite'}</button>
    </p>}
  </>);
}
