// ─── THE ONE LIVE REGION (reviewer 12/12/2026: "the live region is created together with its text, so screen readers miss it") ──────
// A live region announces CHANGES to a region that is already in the page. The toast's old region was mounted with its message in it,
// so there was no change to announce. This region is mounted once, empty, when the shell starts (ensureLiveRegion), and every
// announcement is a text change in it: a toast firing, a Day step marked. The visual toast keeps its look and no longer speaks (the
// toast is role="status" aria-live="off" in HostShellV2), so a message is read once.
const ID = 'neu-ax-live';
let timer = 0;

export function ensureLiveRegion() {
  if (typeof document === 'undefined' || !document.body) return null;
  let el = document.getElementById(ID);
  if (!el) {
    el = document.createElement('div');
    el.id = ID; el.className = 'neu-ax-live';
    el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite'); el.setAttribute('aria-atomic', 'true');
    el.setAttribute('data-neu-ax-live', '');
    document.body.appendChild(el);
  }
  return el;
}

// Say `msg` politely. Cleared first, then set a beat later, so the same words twice in a row are announced twice.
export function announce(msg) {
  const el = ensureLiveRegion();
  if (!el) return;
  el.textContent = '';
  clearTimeout(timer);
  const text = String(msg == null ? '' : msg).trim();
  if (!text) return;
  timer = setTimeout(() => { el.textContent = text; }, 60);
}
