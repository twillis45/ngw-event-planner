# Pre-merge: #347 (pull/347/merge @ cdf38ac4, head 56f07523) — per-guest reply link, guest side

Signed out, made-up payload (no server reached). 390 and 1194, hostv2 guest page.

| Case | Live 9dc89e6d | #347 |
|---|---|---|
| own link ?g=token | no greeting, name empty, no token sent | greeting shown, name filled "Rosa Lane", GET carries g, POST carries guest_token |
| own link, typo typed ("Rosa Lnae") | — | name sent as typed, guest_token still sent (row found by id server-side) |
| shared link | unchanged | unchanged: no greeting, empty name, no token |
| malformed token (g=abc) | — | treated as shared: GET without g, no token |
| well-formed token server doesn't know (= before migration 036) | — | GET carries g, no guest in payload → shared behaviour, no token sent |
| bring a friend from own link + reply=Yes | (can't send: name empty) | shared URL has rsvp=, no g, no token, no reply= |

12/12 (first run read 6 BAD only because the probe compared "Hi Rosa" case-sensitively; the label renders uppercase).
No sideways scroll, no clipping. friends-345 and invite-332 as on live (closed-list forward is #345's, not merged).

Design note (minor): the greeting uses the small uppercase label style — "HI ROSA" at 11px, same as "ASK YOUR HOST".
It reads as a section label, not a greeting. Suggest sentence case at body size, e.g. "Hi Rosa — will you be there?"

Not covered here (needs deploy + migration 036 + signed-in real send): email link carries &g=, server returns guest.name,
host read-back has guest_id, typo'd reply merges onto her row.
