/** A one-per-line box is as tall as its lines, so none is scrolled away (owner 12/30/2026). Used as `ref={(el) => growToLines(el)}`: it measures after every change. */
export function growToLines(el) {
  if (!el) return;
  el.style.height = 'auto';
  el.style.boxSizing = 'border-box';
  el.style.height = el.scrollHeight + (el.offsetHeight - el.clientHeight) + 'px';
}
