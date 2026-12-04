// THE PAGE THEY OPEN, framed (owner, 11/26/2026: "start the invite preview"):
// the guest's own invite page in preview mode (hostv2/src/main.jsx,
// ?invite-preview). One frame for Your invite and its design page. A saved
// change gives the frame a new key, so it reloads.
import { useMemo, useState } from 'react';
import { useKitHost } from './kitHost.js';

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

// note, onTap (Your invite, owner-approved renders frame 1, 12/4/2026): the
// caption says what tapping does, and a tap on the frame opens its design.
export default function InvitePreview({ ev, height, note, onTap }) {
  const host = useKitHost();
  // Before the frame is drawn, so its first read finds it; a saved change
  // re-keys the frame and it reads the new plan.
  handToTheFrame(ev);
  const [full, setFull] = useState(false);
  const key = useMemo(() => { try { return JSON.stringify(ev); } catch { return String(Math.random()); } }, [ev]);
  return (<>
    <div className="pvframe" data-preview-frame data-full={full ? '1' : '0'} style={height && !full ? { height } : undefined}>
      <iframe key={key} data-invite-preview title="The page guests open" loading="lazy"
        src={host && host.previewSrc ? host.previewSrc(ev.id) : '../hostv2/?invite-preview=' + encodeURIComponent(ev.id)} />
      {onTap && !full && <button className="pvtap" data-preview-tap aria-label="Change how it looks" onClick={onTap} />}
    </div>
    <p className="fine" data-preview-note>{note || 'What a guest sees when they tap the link. Nothing is sent from here.'}{' '}
      <button className="link" aria-expanded={full} onClick={() => setFull((f) => !f)}>{full ? 'Show less' : 'See the full invite'}</button>
    </p>
  </>);
}
