// A page's section headings are written ONCE, as an ordered list of { k, label } in the page's own module.
// The page and the desktop plate (plateSections.js) both read it; this derives the by-key lookup so neither retypes a heading.
export const headingMap = (rows) => Object.fromEntries(rows.map((r) => [r.k, r.label]));
