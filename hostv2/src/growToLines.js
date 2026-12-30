/** A one-per-line box is as tall as its lines, so none is scrolled away (owner 12/30/2026). Used as `ref={(el) => growToLines(el)}`: it measures after every change. */
export function growToLines(el) {
  if (!el) return;
  el.style.resize = 'none';   // a dragged height would be undone at the next redraw, so no handle is offered
  // Measuring shrinks the box for a moment, which can pull a scrolled page up: put every scroller back where it was.
  const held = [];
  for (let n = el.parentElement; n; n = n.parentElement) if (n.scrollTop) held.push([n, n.scrollTop]);
  el.style.height = 'auto';
  el.style.boxSizing = 'border-box';
  el.style.height = el.scrollHeight + (el.offsetHeight - el.clientHeight) + 'px';
  for (const [n, top] of held) if (n.scrollTop !== top) n.scrollTop = top;
}
