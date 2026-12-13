// flightFares — the fares a host is comparing, as a shortlist with one chosen (owner 12/13/2026). PURE.
// Fares are typed or taken from a pasted link's address; nothing here looks a price up.
const clean = (s) => String(s || '').trim();

export function addFare(opts, fare) {
  const list = Array.isArray(opts) ? opts : [];
  const total = Number(fare && fare.total);
  if (!Number.isFinite(total) || total <= 0) return list;
  const link = clean(fare.link);
  return [...list, { airline: clean(fare.airline) || 'Another airline', total, ...(link ? { link } : null) }];
}

// exactly one chosen; choosing the chosen one again lets it go
export function chooseFare(opts, i) {
  const list = Array.isArray(opts) ? opts : [];
  if (!(i >= 0 && i < list.length)) return list;
  const was = list[i].status === 'chosen';
  return list.map((o, j) => {
    const { status, ...rest } = o;
    return j === i && !was ? { ...rest, status: 'chosen' } : rest;
  });
}

export const chosenFare = (opts) => (Array.isArray(opts) ? opts.find((o) => o && o.status === 'chosen') : null) || null;
