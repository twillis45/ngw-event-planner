# Pre-merge #345 (pull/345/merge @ 283e75b6) — real-delivery fixes, client side — PASS
Guest page fed a made-up public payload (as the PR's spec): closed list + no +1s → no "bring a friend", Add to calendar
shown, nothing that forwards; +1s welcome and open headcount keep the offer (owner's rule). With startTimeMeans/
arrivalLeadMin in the payload the guest page reads "2:00 PM, dinner at 3:00 PM". guests-e2e both apps, kit-keys,
sheets-esc as expected.
NOT provable before deploy: the server email's When line and the public payload carrying those fields
(backend/app/invite_email.py, routers/rsvp.py), the nudge's wording on a real send, the failed-send message. → a
signed-in real-delivery run after it is live (needs the owner's sign-in).
Still present (on the to-build list): "How many of your 1 are kids?".
