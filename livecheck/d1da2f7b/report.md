# d1da2f7b · (#569-#582: phone round, Screen off, calm entry; all behind ?neu=1) — 7:33 AM EST 12/10
Signed out, read-only, 0 sends, 0 page errors. All PASS, no regressions.
- Stamp d1da2f7b. Regressions PASS: b481, b505-oldbar, b509, b512, b515, b517, b518, b519, b526, b527; b514 errs 0, sends 0.
- Flag OFF (390, 1194): unchanged (normal "Mark as paid" tap, 0 neu-* nodes, no calm screen).
- Flag ON, new: the app opens on a calm cover first ("9 days", plan name, date, "One thing first: pay your caterer.", one key "Open the plan", "Everything else can wait."). After "Open the plan" the hero is as before: hold fills 0.51 at 0.6 s and cancels on release with 0 writes; "Plan parts 4 of 7"; one red late light; no sideways scroll.
- My first flag run read the hold fill as 0 because my script did not tap through the cover; script fixed (livecheck/neu-flag.cjs), not an app problem.
- Not checked: Screen off on The Day (idle 120 s or its key), the rest of the phone round (kit rows, sheets, After, calendar, Samsung pulse).
