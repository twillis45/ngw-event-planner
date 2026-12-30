// AN ORDER IS NOT A BOOKING (owner, 12/11/2026 6:15): "If caterer is a restaurant or fast
// food delivery don't present options to host they don't need. A Pizza Hut or Chipotle
// order doesn't need deposits and crazy communication and needs maybe how to order from
// locally. And contact info."
//
// One rule, read everywhere a vendor's paperwork is decided: a food vendor the host orders
// from (a restaurant, a chain, takeout, pickup or delivery) has no deposit, no contract, no
// insurance and no follow-up chase. What it has is a way to order (call or the store's
// link), a pickup or delivery time, and the store's contact.
//
// Read only from what the host recorded: the category, the name, the notes, and an explicit
// `serviceMode` ('pickup' | 'delivery' | 'order', or 'service' to say it IS a full caterer).
// A name is matched against a short list of well-known chains; anything else needs the
// category or the notes to say restaurant, takeout, pickup or delivery.

const FOOD = /cater|food|meal|restaurant|takeout|take[\s-]?out|pizza|bbq|barbecue|dinner|lunch|eats/;
const ORDER_WORDS = /restaurant|fast[\s-]?food|take[\s-]?out|carry[\s-]?out|pick[\s-]?up|to[\s-]?go|delivery|doordash|uber ?eats|grubhub|instacart|order online|online order/;
const CHAINS = /pizza hut|domino'?s|papa john'?s|little caesars|chipotle|chick[\s-]?fil[\s-]?a|panera|subway|jersey mike'?s|jimmy john'?s|firehouse subs|potbelly|qdoba|taco bell|moe'?s southwest|cava\b|sweetgreen|panda express|popeyes|\bkfc\b|wingstop|buffalo wild wings|olive garden|five guys|shake shack|mcdonald'?s|wendy'?s|burger king|starbucks|dunkin|honey ?baked|boston market|nando'?s|raising cane'?s|zaxby'?s|bojangles|cosi\b|corner bakery|einstein bros|bagel|costco|wegmans|whole foods|harris teeter|giant food|safeway|publix|trader joe'?s/;
const FULL_SERVICE = /full[\s-]?service|staffed|on[\s-]?site|plated|servers?\b|bartend/;
// A room or a table she books is not food she orders. Read from what it is called, not from her notes.
const ROOM = /\b(private (table|room|dining)|dining room|luncheon room|reservations?)\b/i;

const text = (v) => [v && v.category, v && v.name, v && v.notes, v && v.serviceNotes]
  .filter(Boolean).join(' · ').toLowerCase();

/** True when this vendor is a food order, not a hired service. */
export function isOrderVendor(v) {
  if (!v || v.isInformal) return false;
  const mode = String(v.serviceMode || '').toLowerCase();
  if (mode === 'service') return false;
  if (mode === 'pickup' || mode === 'delivery' || mode === 'order') return true;
  if (ROOM.test(`${v.category || ''} · ${v.name || ''}`)) return false;
  const t = text(v);
  if (FULL_SERVICE.test(t)) return false;
  if (CHAINS.test(t)) return true;
  return FOOD.test(t) && ORDER_WORDS.test(t);
}

/** 'pickup' | 'delivery' | null — only what the host recorded. */
export function orderWay(v) {
  const mode = String((v && v.serviceMode) || '').toLowerCase();
  if (mode === 'pickup' || mode === 'delivery') return mode;
  const t = text(v);
  if (/pick[\s-]?up|carry[\s-]?out|to[\s-]?go/.test(t)) return 'pickup';
  if (/delivery|deliver|doordash|uber ?eats|grubhub/.test(t)) return 'delivery';
  return null;
}
