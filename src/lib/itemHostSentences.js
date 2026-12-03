// ─── WRITTEN SENTENCES FOR THE ITEMS HOSTS OPEN MOST ─────────────────────────
// One short line a host would say, keyed by purchase id across every playbook
// (lib/itemHostVoice). Each is true to that line's own research note, which
// stays on the playbook untouched. The Amount header carries every line's
// rate, so a line without an entry here shows no sentence at all.
//
// Entry: { say, changes?, basedOn?, when? } — `say`/`changes`/`basedOn` are a
// string or ({ it, rate, qty, qtyWord, guests, sources }) => string; `when`
// limits a sentence to lines it is true for.

const has = (sources, id) => Array.isArray(sources) && sources.includes(id);

export const HOST_SENTENCES = {
  // ── The four the owner approved (artifact EkmYWitsoeA3FpUtsRMP4W), trimmed
  // on the owner's word (12/3/2026: "Feels wordy and takes over a bit"): the
  // Amount header carries the rate, so a sentence says only what it cannot. ──
  p_ice: {
    when: (it) => /lb\/guest$/i.test(String(it.basis || '')),
    say: 'Covers coolers and glasses. Add a bag if it’s hot.',
    // lib/knowledge/claimFamilies ICE_CHANGE_FACTORS, in host words.
    changes: 'More if it’s hot, outdoors or runs long; less if the venue supplies ice.',
  },
  p_tableware: {
    when: (it) => Number(it.perGuest) > 0 || Number(it.qtyPerGuest) > 0,
    say: ({ sources }) => 'People take a second plate for dessert.'
      + (has(sources, 'jollychef-disposables-2026') ? ' Napkins go faster: about 3 a guest.' : ''),
    changes: 'Fewer for a sit-down meal, more for a long buffet.',
  },
  p_mains: {
    when: (it) => /lb\/guest$/i.test(String(it.basis || '')),
    say: 'Right for a casual party meal.',
    changes: 'More for a big-appetite crowd, less with lots of sides.',
  },
  p_cake: {
    when: (it) => /cake per \d+ guests$/i.test(String(it.basis || '')),
    say: ({ qty, qtyWord, guests }) => `${qtyWord.charAt(0).toUpperCase() + qtyWord.slice(1)} ${Number(qty) === 1 ? 'covers' : 'cover'} your ${guests} guests.`,
    changes: 'Cupcakes instead? Plan one a guest, plus a few.',
    basedOn: 'A planning rule of thumb',
  },

  // ── The lines split from Paper plates (owner ruling 11/23/2026), counted in
  // "sets" with the plates. The napkin line comes from the plates note. ──
  p_tableware_napkins: {
    when: (it) => Number(it.perGuest) > 0 || Number(it.qtyPerGuest) > 0,
    say: 'Napkins go faster than plates; a few extra never hurt.',
  },
  p_tableware_cups: {
    when: (it) => Number(it.perGuest) > 0 || Number(it.qtyPerGuest) > 0,
    say: 'One with every plate.',
  },
  p_tableware_cutlery: {
    when: (it) => Number(it.perGuest) > 0 || Number(it.qtyPerGuest) > 0,
    say: 'A fork, knife and spoon with every plate.',
  },

  // ── Beer, from its note: "~1 alcoholic drink/guest/hour; allocate ~50% to
  // beer for a casual crowd". Only on lines that carry that note. ──
  p_beer: {
    when: (it) => /\/guest$/i.test(String(it.basis || '')) && /50% to beer/.test(String((it.provenance || {}).note || '')),
    say: 'About one drink an hour, half of it beer at a casual party.',
  },
};
