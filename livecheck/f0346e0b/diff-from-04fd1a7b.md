# Live f0346e0b vs 04fd1a7b — main set at 390/1194 (Dec 1, EST)

Covers #402 (c0de6137), #400 + #407 (f0346e0b). The parts probe ran on f5e0c8ea (#406, wording only on part pages),
which went live mid-pass. Read-only, signed out, writes aborted, made-up plans or the built-in sample.

## Regressions
None.

## Expected changes
- **Part pages (#400/#407):** parts-367 now also opens Date & time, Space/seats/helpers and Who sits where. All open
  with steps, a fold and a guide line on both shells at 390 and 1194. (The earlier Date & time miss at 390 under ?shell=new was a probe miss, withdrawn; see summary-400-407.md.)
- **What's new (#402):** newest entry "Every reply reaches you", version 2026.12.01.12. The 2 BADs are the probe
  having no expected heading, not the app.

## No change
Every other probe in the main set at 390/1194 (run.cjs, hostv4, guest kit/sheet, swipe, batch, reach, tags, replies,
v2kit, signed-out, imports, header, list2, sheets-esc, floors, keys, invite v2/v4, couples, lock, section/workflow for
Guests and Calendar, pane, rulings, old guests, leave-kit, per-guest, friends, swipe360, guests-e2e v2/v4, calics,
calback).

Noise: Calendar "Add a date" sheet at 1194 light timed out once on the click; 6/6 clean on rerun.

## 1440/1920 set
Running (resumed on f5e0c8ea); appended when done.
