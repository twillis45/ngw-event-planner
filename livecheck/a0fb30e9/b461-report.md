# #461 (a0fb30e9, v2026.12.04.2) live check, default path

Live on both hosts, first seen 6:53 AM EST (hostv2 stamped 11:51:01Z, hostv4 11:51:16Z).
The check was read-only and used a mocked account: a made-up session in the test browser only. The account backend was answered in the browser, and the plan's saves got a 201 there, so the plan reads as synced; nothing left the browser. API GETs and the invite lookup were also answered in the browser. Every other POST was aborted (cohosts/claim and studio_settings, as before), sms: links were stopped, and the plans were E2E_TEST_. Nothing was sent.
Script: livecheck/b461.cjs. Result: **PASS 8/8** at 390 and 1194 (_b461.log, b461/{390,1194}/). The same script on a2d478e0 failed 8/8: there was no "Replace your edits?" prompt, and Copy and Edit showed the invite with its code on a plan with gaps.

| # | Check | 390 | 1194 |
|---|---|---|---|
| 1a | After "Save these words": "Your own words", no tone lit. Tighter asks "Replace your edits?" with exactly one lit choice, "Keep my words", plus Replace. After Keep, the message keeps her words and still reads "Your own words". In the send sheet, the text link (sms:) holds her words. | ok | ok |
| 1b | Replace: her words are gone, Tighter is lit, and the "Your own words" label is gone. The message starts "E2E_TEST_ Supper at ours: Thursday, December 24 · 6:00 PM, 12 Elm St, …" | ok | ok |
| 2a | Plan with no place, a derived time and a placeholder name. "Copy the invite" shows "Before it can go out": Where it is · Missing / The time guests arrive · Not confirmed / The event's name · Missing. No invite text, no Copy button, and no reply code. | ok | ok |
| 2b | Same plan: "Edit the words" shows "Before it can go out", with no words box and no Save. | ok | ok |

## What's New
"Version 2026.12.04.2 (a0fb30e) · What's new", 85 entries. The top entry is "Your own invite words stay yours" (3 bullets, Dec 4, 6:51 AM EST).

## The known Send bug ("Your latest changes didn't save, so nothing was sent")
Not reproduced. The send sheet opened normally at both sizes. The plan's sync state was: nothing pending, sync stamp present. **Caveat:** my mock answers the plan's saves with 201, so it can't reproduce a save that the real backend rejects. If the bug comes from the server refusing the save, this check won't see it.
