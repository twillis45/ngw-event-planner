// ─── ONE DESKTOP ARRIVAL (owner 12/17/2026: "screen transition on desktop a little jarring ... any click of tiles") ──────────────────────
// With the rail up (`.stagewrap[data-rail="1"]`: a desktop, or a tablet from 1024) the sidebar stays still and only the pane's page changes
// (UX_13 section 1), so a page arriving is not a whole surface rising from the tapped row. It is a fade, and it has no origin.
// Both places that write `--from-y` (a part page: PartsKitV2; a sheet: HostShellV2) ask here, so they cannot disagree.
// The look itself is src/neu-nav.css ("ONE DESKTOP ARRIVAL AND EXIT"); this file is only the question "is the rail up".

/** True when this element sits in the rail layout: the page is a pane, not a layer that rises over the whole screen. */
export const onRail = (el) => { try { return !!(el && el.closest && el.closest('.stagewrap[data-rail="1"]')); } catch { return false; } };
