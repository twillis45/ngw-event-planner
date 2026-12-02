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
};
