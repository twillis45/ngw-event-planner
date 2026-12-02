// ─── WRITTEN SENTENCES FOR THE ITEMS HOSTS OPEN MOST ─────────────────────────
// One sentence a host would say, keyed by purchase id across every playbook
// (lib/itemHostVoice). Each is true to that line's own research note, which
// stays on the playbook untouched; a line without one here gets a sentence
// generated from its own rate. Numbers come from the line, never from here.
//
// Entry: { say, changes?, basedOn?, when? } — `say`/`changes`/`basedOn` are a
// string or ({ it, rate, qty, qtyWord, guests, sources }) => string; `when`
// limits a sentence to lines it is true for.

const has = (sources, id) => Array.isArray(sources) && sources.includes(id);

export const HOST_SENTENCES = {
  // ── The four the owner approved (artifact EkmYWitsoeA3FpUtsRMP4W) ──
  p_ice: {
    when: (it) => /lb\/guest$/i.test(String(it.basis || '')),
    say: ({ rate }) => `About ${rate} lb a guest covers chilling drinks and filling glasses. Grab an extra bag if it’s hot or the coolers are opened a lot.`,
    changes: 'hot weather, a party outdoors or running long, or a venue that already supplies ice',
  },
  p_tableware: {
    when: (it) => Number(it.perGuest) > 0 || Number(it.qtyPerGuest) > 0,
    say: ({ rate, sources }) => `About ${rate} sets a guest, since people take a second plate for dessert or seconds.`
      + (has(sources, 'jollychef-disposables-2026') ? ' Napkins go faster: plan on about 3 a guest.' : ''),
    changes: 'a sit-down meal needs fewer; a long buffet needs more',
  },
  p_mains: {
    when: (it) => /lb\/guest$/i.test(String(it.basis || '')),
    say: ({ rate }) => `About ${rate} lb of the main a guest is right for a casual party meal.`,
    changes: 'a big-appetite crowd, or lots of sides',
  },
  p_cake: {
    when: (it) => /cake per \d+ guests$/i.test(String(it.basis || '')),
    say: ({ rate, qty, qtyWord, guests }) => `One cake serves about ${rate}, so ${qtyWord} ${Number(qty) === 1 ? 'covers' : 'cover'} your ${guests} guests.`,
    changes: 'cupcakes instead (plan one a guest, plus a few)',
    basedOn: 'A planning rule of thumb',
  },

  // ── The lines split from Paper plates (owner ruling 11/23/2026): each is
  // counted in "sets" with the plates, so the generated sentence named the
  // wrong thing. The napkin line comes from the plates note (3 a guest). ──
  p_tableware_napkins: {
    when: (it) => Number(it.perGuest) > 0 || Number(it.qtyPerGuest) > 0,
    say: ({ rate }) => `One napkin with every plate, about ${rate} a guest. Napkins go faster than plates, so a few extra never hurt.`,
  },
  p_tableware_cups: {
    when: (it) => Number(it.perGuest) > 0 || Number(it.qtyPerGuest) > 0,
    say: ({ rate }) => `One cup with every plate, about ${rate} a guest.`,
  },
  p_tableware_cutlery: {
    when: (it) => Number(it.perGuest) > 0 || Number(it.qtyPerGuest) > 0,
    say: ({ rate }) => `A fork, knife and spoon with every plate, about ${rate} sets a guest.`,
  },

  // ── Beer, from its note: "~1 alcoholic drink/guest/hour; allocate ~50% to
  // beer for a casual crowd". Only on lines that carry that note. ──
  p_beer: {
    when: (it) => /\/guest$/i.test(String(it.basis || '')) && /50% to beer/.test(String((it.provenance || {}).note || '')),
    say: ({ it, rate }) => `About ${rate} ${String(it.unit || '').replace(/\s*\/\s*/g, ' or ')} a guest. People have about one drink an hour, and at a casual party about half of that is beer.`,
  },
};
