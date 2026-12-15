// ─── "THE SAME VALUE ON EVERY SURFACE" HELPER (single-source sweep, 12/15/2026) ───
// Owner: "remember single sources. we shouldn't be pulling the same answers from different places."
// harvest(page) reads every VISIBLE leaf text on the current screen and files the ones that state a fact
// (a late count, "N of M" plan parts, days until, a date, a guest count, a dollar figure, a "next" pointer), each tagged with the
// surface it sits on. Door lists (rail tiles, plan rows, tab keys) are read by their own class names. sameEverywhere(hits) folds the
// hits of ONE fact class to the values that disagree. Reads text and class names only: expected values never come from the screen
// (the seed says what they are), and a surface that is not on screen says nothing.
export const FACTS = {
  late: /\b(\d+)\s+late\b/i,
  partsOf: /\b(\d+)\s+of\s+(\d+)(?:\s+(?:plan|parts?|sections?))*\s+(?:handled|done)\b|\ball\s+(\d+)\s+(?:plan\s+)?(?:parts?|sections?)\s+(?:handled|done)\b|\b(\d+)\s*\/\s*(\d+)\s+plan parts|Plan parts\s*·\s*(\d+)\s+of\s+(\d+)/i,
  daysUntil: /\bin\s+(\d+)\s+days?\b|\b(\d+)\s+days?\s+(?:to go|away|left|until)\b|[·,]\s*(\d+)\s+days?\b(?!\s+late)/i,
  dateWord: /\b(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)[a-z]*,?\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+\d{1,2}\b|\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+\d{1,2}\b/,
  guests: /\b(\d+)\s+(?:guests?|invited|confirmed|coming|going|replied|yes|haven.t replied|waiting|pending|repl(?:y|ies))\b|\b(\d+)\s+of\s+(\d+)\s+(?:guests|replied|confirmed|have replied)\b/i,
  money: /\$\s?[\d,]+(?:\.\d\d)?/,
  venue: /Elm Court|42 Elm/i,
  next: /\b(?:is|up)\s+next\b|\bNext up\b|\bNext:/i,
};

export const harvest = (page) => page.evaluate(({ facts }) => {
  const res = Object.fromEntries(Object.entries(facts).map(([k, v]) => [k, new RegExp(v.source, v.flags)]));
  const vis = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && cs.opacity !== '0' && !e.closest('[inert],[hidden],[aria-hidden="true"]'); };
  const SURF = '[data-vp-rail],[data-dn-tile],[data-shell-side],[data-shell-tabs],[data-your-plan],[data-tt-head],[data-shell-cta],.srail,.hero,.escreen,.sheet,.board,header,nav,aside,main,section';
  const surfName = (e) => {
    const s = e.closest(SURF); if (!s) return 'body';
    const d = [...s.attributes].find((a) => a.name.startsWith('data-') && a.name !== 'data-neu');
    return (s.tagName.toLowerCase()) + (d ? '[' + d.name + ']' : '') + (s.className && typeof s.className === 'string' ? '.' + s.className.trim().split(/\s+/).slice(0, 2).join('.') : '');
  };
  const hits = [];
  const all = [...document.body.querySelectorAll('*')].filter((e) => !['SCRIPT', 'STYLE', 'NOSCRIPT', 'SVG', 'PATH'].includes(e.tagName.toUpperCase()));
  for (const e of all) {
    const own = [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join(' ').replace(/\s+/g, ' ').trim();
    const full = e.children.length <= 3 ? (e.innerText || e.textContent || "").replace(/\s+/g, ' ').trim() : '';
    const t = own.length >= 3 ? own : (full.length >= 3 && full.length <= 140 ? full : '');
    if (!t || t.length > 160 || !vis(e)) continue;
    for (const [k, re] of Object.entries(res)) { const m = re.exec(t); if (m) hits.push({ fact: k, value: m[0].replace(/\s+/g, ' '), surface: surfName(e), text: t.slice(0, 100) }); }
  }
  const names = (sel) => [...document.querySelectorAll(sel)].filter(vis).map((e) => (e.innerText || e.textContent || "").replace(/\s+/g, ' ').trim()).filter(Boolean);
  const doors = {
    railTiles: names('.srail-l'), railKeys: [...document.querySelectorAll('.neu-yp-key')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; }).map((e) => (e.textContent || '').replace(/\s+/g, ' ').trim()), planRows: names('.yp-name'), ribbonParts: names('.rk-nm'), ttParts: names('.tt-pl'),
    tabs: names('[data-shell-tab]'),
  };
  const nowEls = names('.is-now, [data-now], [aria-current="step"], .yp-st.is-now, .neu-seg.is-now');
  const heroText = (() => { const h = document.querySelector('.escreen.on'); return h ? (h.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 140) : null; })();
  const planHead = (() => { const h = document.querySelector('.neu-dp-head, [data-your-plan] .yp-head'); return h ? (h.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 140) : null; })();
  const bar = (() => { const e = document.querySelector('.srail .is-on, .srail [aria-current="true"], [data-shell-side] [aria-current="true"], [data-shell-tab].on'); return e ? getComputedStyle(e).getPropertyValue('--neu-c-bar') : null; })();
  const barToken = getComputedStyle(document.documentElement).getPropertyValue('--neu-c-bar').trim();
  const pageText = (() => { const e = document.querySelector('.sheet:last-of-type, [data-part], main, .board'); return e ? (e.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 1800) : ''; })();
  return { hits, doors, nowEls, pageText, heroText, planHead, barToken, bar, title: document.title, view: (document.querySelector('.board') || {}).getAttribute ? (document.querySelector('.board').getAttribute('data-shell-view') || null) : null };
}, { facts: FACTS });

// Fold the hits of one fact class on one screen to the distinct values by surface. A class "agrees" when every surface that states it
// states the same number(s). Words around the number are not compared: "11 late" and "11 steps late" are the same fact.
export const nums = (v) => (String(v).match(/\d+/g) || []).join('/');
export const sameEverywhere = (hits, fact) => {
  const rows = hits.filter((h) => h.fact === fact);
  const bySurface = {};
  for (const h of rows) (bySurface[h.surface] = bySurface[h.surface] || new Set()).add(nums(h.value) || h.value.toLowerCase());
  const values = new Set(rows.map((h) => nums(h.value) || h.value.toLowerCase()));
  return { fact, stated: rows.length, values: [...values], agrees: values.size <= 1, bySurface: Object.fromEntries(Object.entries(bySurface).map(([k, v]) => [k, [...v]])) };
};
