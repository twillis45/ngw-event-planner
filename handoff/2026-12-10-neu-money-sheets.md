## 2026-12-10 · neu-money-sheets · The money sheets in the depth look (?neu=1)

- Canvas MN3 Log a payment: a sheet of its own with a big amount readout (still the amount field; a desktop keyboard types into it), raised category keys that set the same budget entry (picked key pressed, blue light), a 3×4 raised keypad and a lit "Record payment" key. MN4/MN11 Find a way back under: the app's own cut suggestions as raised rows that press in when picked, with "Picked: −$N · still about $M over" counting only savings the app priced. MN5 Split the costs: initials tokens for who's splitting, "What people paid" rows, "Who pays whom" rows (token → pays → token, amount), "Copy for the group chat".
- Left out: the MN11 tall bar and its hatching (no gradient-free pattern token; the sheet keeps its existing money bar), and a hold on paying a vendor's balance (that stays on the vendor sheet, already a hold).
- Test: `hostv2/test/theMoneySheetsAreKeys.test.mjs`. Built on #609 (neu-system-states).
