// ─── GEAR, IN ITS GROUPS (WHO-GOT-IT.md §3, owner approved 12/28/2026) ──────────────────────────────────────────────────────
// An item is in one group: still to get, someone is bringing it, or covered. It counts as covered once it is had, or once the
// person bringing it is confirmed. PURE: the rows are lib/bringRows' (one formula); the confirm is the host's own helperConfirmed.
import { bringRows } from './bringRows';

export function gearGroups(event, capacity) {
  const ev = event || {};
  const ok = (ev.helperConfirmed && typeof ev.helperConfirmed === 'object') ? ev.helperConfirmed : {};

  const rows = bringRows(ev, capacity).map((r) => ({ ...r, confirmed: !!r.helper && ok[r.key] === true }));
  const brought = rows.filter((r) => r.remaining > 0 && r.helper && !r.confirmed);
  const toGet = rows.filter((r) => r.remaining > 0 && !r.helper);
  const covered = rows.filter((r) => r.remaining === 0 || r.confirmed);
  // Skipped lines are in no group or count; they are listed apart so each can be brought back.
  const skipped = ((capacity && capacity.items) || []).filter((it) => it && it.skipped).map((it) => ({ key: it.key, label: String(it.short || it.item || ''), added: !!it.added }));
  return { rows, toGet, brought, covered, skipped, total: rows.length };
}
