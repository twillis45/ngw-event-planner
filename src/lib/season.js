// A WARM-WEATHER ITEM IN A COLD MONTH (owner screenshot, 12/11/2026, 2:33 AM):
// a December cookout led with "Bug spray, citronella, sunscreen, paper towels
// — 1 kit today, 2 days late". `{season:'warm'}` keeps a row only when the
// event falls April through October; `{season:'cold'}` only November through
// March. Read from the event's own date, by month alone. No date, no gate:
// the row shows, as every gate does when its answer is unknown. Northern
// hemisphere: the product is US-only today.
export function seasonShown(event, season) {
  const d = String((event && event.date) || '').slice(0, 10);
  const m = /^\d{4}-(\d{2})-\d{2}$/.test(d) ? Number(d.slice(5, 7)) : NaN;
  if (!m) return true;
  const warm = m >= 4 && m <= 10;
  return season === 'cold' ? !warm : warm;
}
