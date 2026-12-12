# Attorney packet — December 2026

**For:** `[OWNER: attorney name]` · **From:** No Guesswork Systems LLC · **Sent:** `[OWNER: date sent]`
**Supersedes for review:** `ATTORNEY_COVER_MEMO.md` (11/11, updated 11/20). The questions below are the same 16 notes in `COUNSEL_QUESTIONS_OPEN.md`, now in priority order, plus new questions raised by what has shipped since 11/20.
**Checked against:** the app repository's `main` at `3185dfe` (December 2, 2026). **Receipt photos (P31, question 17, and the shipped row) were added 12/12/2026 against `main` at `068e13445`; every other row is as of 12/2.**
> **ON HOLD (12/2/2026, owner):** do not send until the first scheduled runs of the two nightly purges (section 6a) are verified in `cron.job_run_details` (due the morning of 12/3), so that the privacy page's retention promises are proven true when you read them.

**Please review the corrected text.** On December 3, 2026 the owner had the terms and privacy pages corrected to match the product (section 6, before and after). Those corrected pages are the version for your review. The refund policy is unchanged. Every fact below cites the file that makes it true; anything the code cannot show is marked **Unverifiable** or asked as a question. Nothing here is legal advice, and it asks you for yours.

---

## 1. Where things stand

- **Three policies have been live since November 20, 2026, published before your review by the owner's choice.** Production had been taking payments since 11/7 with no policies. They are at `https://events.noguessworksystems.com/hostv2/legal/privacy.html`, `terms.html` and `refunds.html`. On 12/2 each returned 200 and matched the repository's copy byte for byte (`hostv2/public/legal/*.html`).
- **The text published 11/20 was wrong in places that matter**; all but item F were corrected in the pages dated December 3, 2026 (section 6). Section 3 lists every claim checked. The ones that change what a customer is promised (item F was fixed after the first check and is kept for the record):

| # | Published text says | The product does | Where |
|---|---|---|---|
| A | Terms §4: only your **first** event is free; any later event needs the pass | **Every** event is free. The pass is needed only for briefs to more than one vendor, or a destination or multi-day event. The owner ruled this on 11/13, before the policies went live, and the terms were never updated. | `src/lib/passGate.js:1-18, 93-100` |
| B | Privacy §4, Terms §8: "you cannot send a free-form prompt" to the AI | The in-app **Ask** feature passes the host's own typed conversation to Anthropic, under a server-written system prompt | `backend/app/routers/ai.py:92, 343-400` |
| C | Privacy §3: plan reminders "may" be sent; the week-before reminder is not live | A **week-before reminder** and a **Monday "This week" email** are sent by the daily `ngw-host-reminders` cron, which runs in Render's "ngw-events-backend" Blueprint (owner's screenshot 12/2/2026: last run Successful) | `render.yaml:155-165`; `host_reminders.py:118-355` |
| D | Privacy §1: guests get no identity; a reply is tied only to the invitation code | An invitation emailed through the app now carries **a reply link for that one guest**. It shows her name and attaches her reply to her guest-list entry. | `supabase/migrations/036_guest_links.sql`; `backend/app/routers/communication.py:592-602` |
| E | Privacy §1: guest dietary details never reach vendors unless the host passes them on | Every vendor brief carries **counts per diet** (e.g. "2 gluten-free"), drawn partly from guests' replies. No names are included. | `backend/app/routers/vendor_brief.py:148-195, 235-237` |
| F | Privacy §8: "Data in transit is encrypted (HTTPS)"; privacy §4 lists Cloudflare only for the sign-in bot check | **Resolved 12/2, about 7 PM EST:** `http://` and the old github.io address now redirect to `https://`, with HSTS (30 days). The fix puts **Cloudflare in front of every request** to the app, so the Cloudflare row in privacy §4 had to widen (row T37; done in the 12/3 page). | Checked live 12/3: `http://events…/hostv2/` answers 301 to `https://`, `server: cloudflare`, `strict-transport-security: max-age=2592000` |
| G | Privacy §4: OpenWeather gets coordinates, "never" the venue's name | The forecast lookup sends a ZIP, "City, ST", or the venue's name when no town is given | `backend/app/routers/weather.py:93-121` |
| H | Privacy §6 / Terms §12: account deletion removes the account's events and what hangs off them | One table, `email_stops`, kept every emailed address with its event id and **had no deletion path**: not on event deletion, not on account deletion, not on a schedule. **Fixed 12/2/2026:** migration 038 applied in production (verify true/true/true/0; 9 orphan rows removed). Event-level stop records now go with the event or account; account-level opt-outs are kept by owner decision (question 27). | `supabase/migrations/031_email_stops.sql:15-24`; `backend/app/host_email.py:56-63` |
| I | Privacy §2 / Terms §3: only a studio's members can read or change a plan | **Co-hosts** a host invites to one event can read and change the whole event record (budget and cost-split included), though not delete it | `supabase/migrations/026_event_cohosts.sql:63-71` |

- **A $49 price test is built and switched off.** The server charges $39 unless two Render settings are both filled in. When they are, a set share of devices is charged the test price instead (`stripe_payments.py:81-124`; `config.py:86-93`; `render.yaml:70-78`). The owner approved the test on 11/19 and decided on 11/28 to keep $39 for now (`HANDOFF.md:231`). **Confirmed by the owner, 12/2/2026 (evening, EST):** neither setting is set in Render, so the test is off in production and every host is charged $39. The code alone could not show this.

## 2. Questions, in priority order

Answer by number, or strike any that do not apply. **Tier 1 blocks the $49 test** and any re-publication of the terms. The 16 original notes keep their source text in `COUNSEL_QUESTIONS_OPEN.md`; the new ones (marked **new**) come from section 3.

### Tier 1 — price, payment, tax, and the $49 test

1. **Terms §4(a), sales tax.** Checkout adds no tax line. Stripe's automatic tax and Managed Payments (merchant of record) are off (`stripe_payments.py:423-437`; no `automatic_tax`, `tax_rates` or `tax_code` anywhere in `backend/app`, `src` or `hostv2/src`). Is that right for a one-time digital service sold to US consumers? Which states require collection at this volume, and must the price say "plus tax"?
2. **Terms §4(b), price changes.** Is "we may change the price for future purchases" enough, or is a notice period needed?
3. **new — the price test itself.** The test is off in production today (owner, 12/2), so nothing below applies until it is switched on; this question is what we need answered before switching it on. While the test runs, two people can be shown different prices for the same pass, by device (a random key in browser storage, `ngw-pass-price-key`, `src/lib/passPrice.js:113-150`). The pass sheet, the buy button and the refund line all show that device's price (`HostShellV2.jsx:20752, 20790`). Is per-device price variation lawful as built? What must the terms and the sheet say? Would "Today it is $39" in Terms §4 become false for test devices once it runs?
4. **new — the price key.** Is `ngw-pass-price-key` a device identifier that needs disclosure or consent? It is not named in the privacy policy. The price a device saw is sent to analytics (`src/lib/analytics.js:244-249`), and privacy §3 does say that.
5. **Terms §4(c), the preview period.** Does "we'll tell you before anything changes" create an obligation to define? Billing has been live since 11/7, so the preview period is no longer in effect (`passGate.js:49-52, 68-70`).
6. **new — the free tier as published.** The terms in force describe a narrower free tier (first event only) than the product gives (every event). Does correcting it need anything beyond a new version with a new effective date?
7. **Refund §3, the rule against the code.** These questions are unchanged: partial refunds left out; no repurchase after a full refund; a dispute switching the pass off before it is decided; Stripe, not our code, enforcing "one refund per pass"; old self-contained briefs not recorded. **New:** the 14-day, no-new-brief rule is checked by a hand-run database query (`docs/RUNBOOK.md:356-368`). Is a "no questions asked" promise defensible without an automated or written record of each check?
8. **Terms §13, changes.** Is in-app notice enough? There is no email notice for policy changes, signed-out hosts get none, and no notice mechanism exists in code (searched; **Unverifiable**, none found). This is urgent because items A–I above need a re-publication.

### Tier 2 — sensitive data and who is responsible for it

9. **Privacy §1, sensitive guest data.** Access needs can describe a disability, and diets can reveal health or religion. Do state sensitive-data rules require opt-in, a notice on the invite form, or a limit-use right? **New facts for this question:** item E (diet counts reach every vendor brief automatically), and item D (a per-guest link shows the guest's name to anyone the email reaches).
10. **Terms §6, hosts and guest data.** (a) Is the host a separate controller, with us as service provider, and do we need a processor clause? (b) Who is the CAN-SPAM "sender" of invitations sent through the app? (c) Is a host indemnity appropriate? **New:** guest emails and phones are now imported with a guest list (What's new, 11/29), and an emailed invite now identifies one guest (item D).
11. **new — email classification.** Are the Monday "This week" email and the week-before reminder transactional or commercial? They carry "Stop plan reminders" and one-click unsubscribe, but no postal address. Only offer emails carry one, and none are sent today (`host_reminders.py:113, 380-387`; `prepare_offer` has no caller).
12. **new — analytics after opt-out.** When a host turns analytics off, our server still records purchases, refunds and disputes, reminders sent, and email delivery outcomes under a scrambled account code (`backend/app/analytics.py:32-33, 45-147`). Privacy §3 discloses this, but the Settings row says "Off. Nothing about how you use the app is sent." (`HostShellV2.jsx:21471`). Is disclosure enough, or should the switch stop these too? The switch also now follows the account to every signed-in device (`HostShellV2.jsx:2821-2823`), while the policy says "from that browser."
13. **new — retention with no end.** `email_stops` keeps addresses indefinitely (item H). Should it be disclosed as a suppression list, kept only for addresses that actually stopped, or deleted with the event?
14. **new — co-hosts.** Co-hosts can read and change the whole event, including budget and the names and amounts in "Split the costs" (item I; `src/lib/costSplit.js:12-13`). Is the co-host disclosure adequate?
15. **Terms §5, disputes.** Is suspending the pass on a dispute, before it is decided, enforceable and fairly disclosed? Should a won dispute restore access by default? The code still does not restore it (`stripe_payments.py:680-681, 814-815`).
16. **Terms §12, deletion and shutdown.** (a) Are "security and administrative records" adequately described? (b) What is a pass holder owed if the service ends? (c) Privacy §6 and Terms §12 must agree. **New:** the deletion function now lives in `supabase/migrations/025_guest_photos.sql:166-222` and also removes the host's photo (`account.py:92-100`). Item H is the gap.
17. **new — receipt photos.** A host can now keep a photo of a shopping receipt with the receipt (P31). A receipt can show a store, items, a partial card number and a name. Is the disclosure adequate (who can read it, a 7-day grace after removal, removal with the plan and the account), and is "kept while the plan exists" an acceptable retention period, or should it end a set time after the event, as guest photos do at 90 days? The owner has not chosen.

### Tier 3 — warranty, liability, forum

17. **Terms §10, disclaimer.** What wording and conspicuousness does Maryland require? Do allergy and food-safety content need a stronger, separate disclaimer? Allergies flow from guests' replies into the host's plan and, as counts, to vendors.
18. **Terms §11, liability.** Owner filled: the greater of 12 months' payments or $100. Which carve-outs are required? Is a cap tied to a $39 purchase enforceable?
19. **Terms §14, disputes.** (a) Courts or arbitration (with a class waiver and small-claims carve-out), and is either worth it at this price? (b) Consumer-protection overrides in hosts' home states. (c) Should informal resolution be mandatory first? Owner filled: Maryland law and courts, no county.

### Tier 4 — scope, content, boilerplate

20. **Terms §9, content.** (a) License scope and survival after deletion. (b) Who owns AI output? **New:** item B, the host's own typed question goes to Anthropic; contract files a host chooses to extract go to OpenAI (`ai.py:479-600`). (c) The name is not trademark-cleared (`src/lib/brand.js:22-24, 62-78`). Does "belongs to" overclaim?
21. **Terms §7, vendors.** Are vendors bound by terms they never saw? Does the brief page need its own notice? A brief now also shows the host's name and day-of contact phone and the headcount (`vendor_brief.py:201-238`). There is still no button to switch a brief link off (`vendor_brief.py:29`).
22. **Terms §2, eligibility.** Owner filled: 18. Are guests who reply through a link bound by the terms, or only by the invite footer's notice? There is still no age check (searched `HostShellV2.jsx`, `InviteV2.jsx`).
23. **Terms §8, acceptable use.** Should we reserve a right to suspend? No suspension mechanism exists; it would be done by hand.
24. **Terms §1, incorporation.** Should the privacy and refund policies be incorporated by reference, and which controls on conflict?
25. **Terms §15, boilerplate.** Please confirm each clause for Maryland.

**new — 27. Suppression versus deletion.** Owner decision 12/2/2026: when a host stops plan reminders or offers, the address and that choice are kept after the account is deleted, so the address is never emailed again (`backend/app/host_email.py`, `STOP_KEY`; privacy §5 says so in the 12/3 page). Is keeping a do-not-email record after a deletion request permitted, or required, under CAN-SPAM and the state privacy laws, and is the disclosure enough? Should the record keep less (for example, a hash of the address)?

**new — 28. The security page's safe-harbor line.** A "Reporting a security problem" page and `/.well-known/security.txt` are built on branch `security-contact`, to ship with the next release. The page says, in the owner's words (12/2/2026): "We won't take legal action against good-faith research that follows these rules." The rules ban load testing, social engineering, touching other people's data beyond the minimum needed, sending real emails or texts, and live payments. Is that line enforceable and well-scoped? What does it waive, and should it be narrowed or conditioned (for example on the Computer Fraud and Abuse Act and DMCA anti-circumvention claims, or on giving us time to fix before disclosure)? We have not strengthened it pending your answer. Source: `docs/legal/SECURITY_POLICY_DRAFT.md`.

**new — 26.** Several new recipients are not yet listed in privacy §4 (Cloudflare's row was widened in the 12/3 page, T37): calendar services that fetch a host's subscription feed by secret link, Google Fonts, and the server's own Sentry reports (section 3, rows T11, T25 and T26). Does each need a row?

## 3. Every claim, checked against the code (12/2/2026, `main` 3185dfe)

Status: **True** = still holds (current file:line given); **Changed** = the product moved, with the replacement text; **Unverifiable** = set outside the code (a dashboard or hosting setting), so the owner must confirm. Line numbers in the drafts' `⟶ ⟵` citations are stale throughout; the current ones are below.

### 3a. Money (Terms §4, §5, §12; Refund; Privacy §1, §4, §5)

| # | Claim | Status | Evidence | Replacement text if changed |
|---|---|---|---|---|
| M1 | First event free; later events need the pass | **Changed** (item A) | `passGate.js:1-18, 93-100, 106-113` | "Planning is free on every event, including one complete vendor-brief loop." |
| M2 | Three pass reasons | **Changed** | `passGate.js:93-100` (destination, multi-day); brief gate `:167-177` | Two reasons: briefs beyond the first vendor; a destination or multi-day event. Events stamped under the old third reason are treated as free (`:106-113`). |
| M3 | Sample events never use up the free event | **Changed** (no free event left to use up) | `passGate.js:72-78, 205` | "Sample events are never gated and the pass is never sold for one." |
| M4 | Decided once at creation; a free event stays free | True | `passGate.js:21-27, 93-100, 119-123` | |
| M5 | A vendor already briefed is never cut off | True | `passGate.js:28-31, 172-173` | |
| M6 | One-time payment, not a subscription | True | `stripe_payments.py:432` (`mode="payment"`) | |
| M7 | No second purchase once one is recorded | True | `stripe_payments.py:398-407` | |
| M8 | Vendors are never charged | True (a commitment stated in app copy) | `passGate.js:54-59`; `HostShellV2.jsx:20754` | |
| M9 | "Today it is $39," fixed on the server | **True**: the price-test settings are unset in production (owner, 12/2) | `stripe_payments.py:71, 81-124, 419` | Before the test runs: "the price shown in the app before you buy." |
| M10 | Charged in US dollars | True | `stripe_payments.py:426` | |
| M11 | No sales tax added | True | `stripe_payments.py:423-437` | |
| M12 | Preview period | True as a rule; not in effect since billing went live 11/7 | `passGate.js:49-52, 68-70` | |
| M13 | Full refund ends the pass; partial keeps it | True | `stripe_payments.py:682-685, 495-496`; migration 020 | |
| M14 | A dispute suspends; a won dispute does not restore | True | `stripe_payments.py:680-681, 814-815, 838-845` | |
| M15 | 14 days, no new brief since purchase | True; checked by hand | `src/lib/refundRule.js:17, 27-28`; `docs/RUNBOOK.md:356-368` | |
| M16 | Refund line shown before checkout | True; names the device's price | `HostShellV2.jsx:20790` | |
| M17 | "Your receipt comes from Stripe" (Refund §1; also Refund §2 and §5 ask hosts to use "your Stripe receipt") | **True now; it was untrue before.** The owner's earlier screenshot (12/2, about 8:30 PM EST) showed Stripe's receipt emails for successful payments and refunds both OFF. A later screenshot from the owner (Settings → Business → Customer emails) shows both **ON**. Our backend sends no receipt of its own: checkout sets no `customer_email`, `receipt_email` or `invoice_creation` (`stripe_payments.py:423-459`), and the payments router imports no email module (`:40-53`). So Stripe's receipts are the only receipt a host gets. The owner attests (12/2) that no host paid while receipts were off, so no buyer went without one. | `REFUND_POLICY_DRAFT.md:30, 37, 90`; `HostShellV2.jsx:4776, 4785` | None. |
| M18 | Refund of the pass if the service shuts down | **Unverifiable** (an owner commitment, no mechanism) | Only a pause-new-sales switch exists, `config.py:78-84` | |
| M19 | Purchase record kept after deletion, unlinked | True | migration 021:73-74; `account.py:127` | |
| M20 | Purchase record holds "which event and the Stripe session" | **Changed** (incomplete) | `stripe_payments.py:753-761` | Add: studio id, account id, amount, currency, Stripe payment id, purchase time. |
| M21 | Stripe metadata list | True (also `kind`, `sku`, neither personal) | `stripe_payments.py:450-459` | |

### 3b. Personal data, retention, deletion (Privacy §1, §2, §5, §6, §7; Terms §2, §3, §6, §7, §12)

| # | Claim | Status | Evidence | Replacement text if changed |
|---|---|---|---|---|
| P1 | Only name and answer are required on a reply | True | `hostv2/src/InviteV2.jsx:699-707` | |
| P2 | List of reply fields | **Changed** | migration 034:21-25; `rsvp.py:604-623` | Add: "for a group trip or retreat, which of the host's proposed dates work for you." |
| P3 | Mailing address only when the host turned it on | True | `rsvp.py:654-656` | |
| P4 | Host, studio members and co-hosts see replies | True | `rsvp.py:743-791` | |
| P5 | Sensitive fields "shown only to the host" | **Changed** (contradicts P4) | same | "…shown only to the event's host, studio members and co-hosts." |
| P6 | Other guests see only a count of yeses | True | `rsvp.py:452-462, 497-499`; `InviteV2.jsx:596-602` | |
| P7 | Host-device preview shows up to two first names | **Changed** | `InviteV2.jsx:604-617, 630-646` | "…up to two first names, and the initials of up to five guests who said yes." |
| P8 | A reply's analytics event is the answer and event type | **Changed** (one more field) | `InviteV2.jsx:794` | Add "and whether the reply reached our server." |
| P9 | Host reply alert says who answered and how | True, incomplete | `host_alerts.py:147-158, 254-267, 278-320`; migration 037:16-20 | Alerts go to the studio owner; the device notification adds "N said yes"; replies held for the next alert are stored (guest name and kind of answer) until sent. |
| P10 | No identity set on a guest | **Changed** (item D) | migration 036:1-35; `rsvp.py:622-627` | "An invitation the host emails you through the app carries a link of your own; it shows the name the host saved for you, and your reply is attached to that entry." |
| P11 | Invite link is one random code anyone holding it can use | **Changed** | `guest_links.py:44, 48-59`; `communication.py:592-598`; `InviteV2.jsx:249-257, 1301` | Add: a per-guest link also shows that guest's name; forwarding the email forwards it; the in-app forward strips it. |
| P12 | 500 distinct replies per invitation | True | `rsvp.py:176, 542`; rate limits `:164-166` (30/min per IP, 20/min per code) | |
| P13 | Co-host emails stored to invite them | True | migration 026:29-38; `cohosts.py:127-166` | |
| P14 | Only studio members read or change a plan | **Changed** (item I) | migration 026:63-71 | "…and co-hosts invited to that event, who can read and change it but not delete it." |
| P15 | Host data list | **Changed** | `routers/host_photos.py:1-22`; `communication.py:592-596` | Add: "your photo, if you add one (guests see it on your invitation)"; "guests' email addresses and phone numbers you enter or import." |
| P16 | Guest questions: unticked opt-in; stop clears the address; host never sees it | True | `guest_messages.py:130, 194-215, 597` | |
| P17 | Invite opens counted with a salted hash, no IP | True | migration 024:14-18; `guest_messages.py:247-250` | |
| P18 | Guest photos: metadata stripped, private bucket, 5-minute links, 90-day purge | True | `guest_photos.py:85-86, 251, 767`; `render.yaml:133-139` | |
| P19 | Vendor brief excludes guest dietary details | **Changed** (item E) | `vendor_brief.py:148-195, 235-237` | "…carries the headcount and counts per diet (for example, 2 gluten-free), drawn partly from guests' replies, never names." |
| P20 | Brief contents (Terms §7) | **Changed** | `vendor_brief.py:201-238` | Add: host name, day-of contact name and phone, headcount, diet counts. |
| P21 | No button to switch a brief link off | True | `vendor_brief.py:29` | |
| P22 | Helper links: fixed fields; analytics yes/no only | True | `helper_link.py:20-22`; `src/lib/flowAnalytics.js:75-76` | |
| P23 | RSVP purge "run by hand" | **Changed — untrue from publication until 12/2/2026, now fixed.** pg_cron was not enabled, so `purge_old_rsvp_submissions` never ran on a schedule; whether it was ever run by hand is unknown. Since 12/2 (owner, about 8:25 PM EST): pg_cron job `purge-rsvps`, `0 4 * * *` UTC, made date-safe by migration 039. A catch-up run deleted 2 replies older than the window. | migration 009:111-155; 039 (branch `purge-schedule` @ 8e2393c) | Page now says "A nightly job does this" (section 6). |
| P24 | Guest-activity purge "nightly where the scheduler is on" | **Changed — untrue from publication until 12/2/2026, now fixed.** Since 12/2: pg_cron job `purge-guest-activity`, `15 4 * * *` UTC. The catch-up deleted 5 stale device codes and no guest activity (none was past the window). | migration 024:180-201 | Page now says nightly (section 6). |
| P25 | Photo purge runs nightly | True: the `ngw-guest-photo-purge` cron exists in Render's "ngw-events-backend" Blueprint, last run Successful (owner's screenshot, 12/2/2026), as `HANDOFF.md:35` recorded | `render.yaml:133-139` | |
| P26 | Retention list complete | **Changed** | migration 036 (no purge; ends with the event), migration 031 (no deletion at all, item H); email card pictures kept 90 days (`backend/app/email_pictures.py:1-23`) | Add the three. |
| P27 | What account deletion removes | True with one gap (item H); citation moved | `025_guest_photos.sql:166-222`; `account.py:31-42, 92-100, 127`; `HostShellV2.jsx:21698-21770` | Add "your photo"; resolve `email_stops`. |
| P28 | Sign-in by link or code | True | `HostShellV2.jsx:2716, 2781` | |
| P29 | No age check | True | searched `HostShellV2.jsx`, `InviteV2.jsx` | |
| P30 | Guest data in money features | **Changed** (not disclosed) | `src/lib/costSplit.js:12-13`; `src/lib/shoppingSpent.js:97-141` | "Split the costs stores the names you add (one tap adds guests who said yes) and who paid what. What you paid is amounts you type." **Corrected 12/12/2026:** "never a receipt image" is no longer true; a host can now keep a photo of a receipt (P31). |
| P31 | Receipt photos: who can read them, and how long they are kept | **New 12/12/2026 (not disclosed).** **No fixed retention period.** A photo is kept while its plan exists and a receipt in the plan names it. It is removed (a) when the plan is deleted, at the next nightly sweep (3:17 AM EST; the file is unreachable from the moment the plan is gone); (b) when the host removes it or deletes the receipt, after a **7-day grace** (`SWEEP_GRACE_HOURS = 168`) so Undo and a late phone sync do not lose it, at the next nightly sweep; (c) when the account is deleted, before the Auth record is deleted. A plan edited within the last 7 days is skipped, so a photo with no receipt on a plan edited every few days is swept only once the plan has been quiet for the grace. The 7 days is an implementer's choice (migration 043), not an owner ruling. Verified 12/12/2026: the production attestation passed 293 of 293 with migrations 042 and 043 present, `receipt_photos` RLS on with no policy, and the purge function closed to browser roles; the Render purge cron ran Successful with the receipt line ("Removed 0 receipt photo(s)", nothing was due). | migrations 042, 043; `receipt_photos.py:57, 188`; `purge_guest_photos.py:49-52` | Add to Privacy §1 and §5: the photo, who can read it, that it is removed with the plan or the receipt after a week, and with the account. **Owner decision open:** keep "while the plan exists", or add a rule such as "N days after the event" (guest photos use 90). Not chosen. |

### 3c. Third parties, tracking, email, hosting (Privacy §3, §4, §8, §9; Consent; Terms §8–§10)

| # | Claim | Status | Evidence | Replacement text if changed |
|---|---|---|---|---|
| T1 | PostHog: no autocapture, no automatic page views, no recording | True | `src/lib/analytics.js:163-166` | |
| T2 | Manual page views; codes stripped from addresses; referrer cut to its domain | True | `analytics.js:338-372` | |
| T3 | Name, email, phone stripped before sending | True | `analytics.js:170-179, 320-326` | |
| T4 | Signed-in host identified by a hash, "never by your business name" | **Changed** | `analytics.js:198-236`; the older app still calls `identifyStudio` (hash of the business name), `src/App.js:46178` | "…or, in the older app, a scrambled code of your business name." Or retire `identifyStudio`. |
| T5 | Campaign tags, referrer host, pass price on events | True | `analytics.js:107-151, 183, 244-249` | |
| T6 | Opt-out controls | True | `HostShellV2.jsx:12462, 21464`; `analytics.js:41-74` | |
| T7 | Opt-out applies "from that browser" | **Changed** | `HostShellV2.jsx:2821-2823` | "…from that browser and, when you're signed in, on your other devices." |
| T8 | Settings line "Nothing … is sent" | **Changed** (question 12) | `HostShellV2.jsx:21471`; `backend/app/analytics.py:32-33, 140-147` | "Off. This browser sends nothing. Our server still records purchases, refunds, reminders and email delivery under a scrambled code." |
| T9 | Events relayed through our server; IP passed on; no copy kept | True | `routers/analytics_relay.py:28-29, 47-62` | |
| T10 | Server-side PostHog events | True | `analytics.py:45-137`; `host_reminders.py:218-224`; `main.py:281-292` | |
| T11 | Sentry: personal data off, 10% traces | True, incomplete | `src/lib/sentry.js:31-37`; server reports too, `backend/app/main.py:53-67` (no personal data, no traces) | Add the server's error reports. |
| T12 | Sign-in emails have no stop link | True | sent by Supabase through Resend (`HANDOFF.md:2582`) | |
| T13 | Host-sent emails: "host via No Guesswork," stop link, List-Unsubscribe | True | `communication.py:575-615, 924, 940`; migration 031 | Add: an emailed invite carries the guest's own reply link. |
| T14 | Reply alerts at most one an hour per event | **Changed** | `host_alerts.py:62-66`; migration 037 | "…at most one an hour (one every 15 minutes on the event day); replies held back arrive in the next alert." |
| T15 | Guest notices carry a stop link | True | `guest_notices.py:1-15, 47-54`; `guest_messages.py:580-590` | |
| T16 | Plan reminders "may" be sent; none live | **Changed** (item C): both reminders are sent by the running cron | `render.yaml:155-165`; `host_reminders.py:118-355` | Corrected in the 12/3 page (section 6). |
| T17 | Offers only with the sign-up tick; none sent | True | `host_email.py:54-55`; `prepare_offer` has no caller | |
| T18 | Postal address in the footer | **Changed** (scope) | `host_reminders.py:113, 380-387` | Only offer emails carry it. |
| T19 | Device push stores endpoint and keys, "nothing else" | **Changed** | migration 035; `routers/push.py:51-63, 115-118` | Add "and the time zone your device reports." |
| T20 | Push says who answered and the event name | **Changed** | `host_alerts.py:254-267`; `swTemplate.js:144-145` | Add the yes-count and the event-day 15-minute window. |
| T21 | Push services named | True | `web_push.py:47-51` | |
| T22 | Supabase in the US | **True — confirmed by the owner 12/2/2026:** us-west-2, West US (Oregon) | dashboard setting | |
| T23 | Render in the US | **True — confirmed by the owner 12/2/2026:** `ngw-events-api` runs in Oregon (US West), the same region as Supabase | dashboard setting | |
| T24 | Turnstile from `challenges.cloudflare.com` | True | `src/components/SignInCheck.jsx:18`; `HostShellV2.jsx:2716` | |
| T25 | "GitHub Pages serves the app" | **Changed** | `HANDOFF.md:22, 37-42` | "GitHub Pages, at events.noguessworksystems.com." Also add Google Fonts, loaded on every page (`hostv2/index.html:74-91`). |
| T26 | Full list of recipients | **Changed** | calendar feed `backend/app/routers/calendar_feed.py:124-145`, `CalendarSheet.jsx:322, 338` | Add calendar services (row below). |
| T27 | HTTPS in transit | **True since 12/2, about 7 PM EST** (item F) | Checked live 12/3: http 301 to https; HSTS 30 days; `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `X-Content-Type-Options: nosniff`. Reported by the merge-queue session, not visible in code: TLS 1.2 minimum, SSL Full (strict) | |
| T28 | Stripe metadata | True | `stripe_payments.py:450-458` | |
| T29 | Resend row and retention | **Changed** (scope) | `host_reminders.py`; `email_pictures.py:1-23` | Add reminders; email card images stored with us 90 days. |
| T30 | OpenWeather never gets the venue's name | **Changed** (item G) | `weather.py:93-121`; also called from the guest page, `InviteV2.jsx:430-433` | "The venue's ZIP or town (or its name if no town is entered), then its coordinates and the date." |
| T31 | Map lookups get the venue text | **Changed** | `HostShellV2.jsx:964, 977-982, 1848, 19477` | "Address text you type in any address field, lodging included." |
| T32 | Kroger gets item names | **Changed** | `routers/kroger.py:363-365, 452-471` | Add "and a ZIP to find nearby stores." |
| T33 | AI: server-written prompts only, no free-form prompt | **Changed** (item B) | `ai.py:57-58, 92, 115-122, 343-400, 479-600`; Ask at `HostShellV2.jsx:20891-20909` | "Questions you type into Ask go to Anthropic with the plan figures needed to answer; documents you choose to extract go to OpenAI; named drafting features use OpenAI. The instructions given to the AI are ours. Limits: 15 a minute and 200 a day per account." |
| T34 | Instacart, DocuSign, lodging previews, BLS/openFDA/Crossref | True | `instacart.py:59-64`; `docusign.py`; `lodging.py:276, 588` | |
| T35 | Third-party keys never in the app | **Unverifiable** | `REACT_APP_OPENWEATHER_KEY` and `REACT_APP_GOOGLE_MAPS_KEY` are compiled in if those repository variables are set (`.github/workflows/pages-from-source.yml:162-163`) | |
| T36 | In-app notice before a policy change | **Unverifiable** | no notice code found (searched for a policy version or notice) | |
| T37 | Cloudflare sees only the sign-in bot check (privacy §4) | **Changed** (12/2); **corrected in the 12/3 page** (section 6) | Every page and asset request now passes through Cloudflare's proxy (`server: cloudflare`, `cf-ray` headers, checked live 12/3) | Widen the row: "Cloudflare: every request your browser makes to the app, including your IP address and browser details, because it delivers and secures the site; and the sign-in bot check (Turnstile)." |
| T38 | Security safeguards (privacy §8) | **Unverifiable in code**; reported 12/2 by the merge-queue session | Supabase leaked-password protection on (a dashboard setting); migration 029 applied in production (`supabase/migrations/029_*.sql`: a deleted event's id can never be reused, so its old replies, links and files cannot be reclaimed) | None needed; §8 already avoids claims it cannot back. |

New row for privacy §4 (calendar feed): **Calendar services (Google, Apple, Microsoft, or whatever app the host subscribes with).** They receive step names, vendor names ("Deposit due · <vendor>", no amounts), the host's own dated items, the event name and alarm times, fetched about every six hours by a secret address (24+ characters) that "Turn it off" clears. `calendar_feed.py:16-17, 124-145`; `src/lib/planCalendar.js:197-206, 426-437`. The feed's own header says it never carries money; vendor names in "Deposit due" rows are not amounts, but the header should be reread.

## 4. What shipped since 11/20 that touches personal data or money

| Shipped | When | What it touches | Where |
|---|---|---|---|
| Week-before plan reminder (daily job) | 11/20 (#186); runs daily in Render (owner's screenshot, 12/2) | Host email; event name and date to Resend; one analytics event | `host_reminders.py:118-224`; `render.yaml:155-165` |
| Email card pictures | 11/20 | A picture of the invite card, stored with us 90 days, served by token | `backend/app/email_pictures.py` |
| Date poll on the invite | owner-dated 11/21 | Each guest's date picks | migration 034 |
| Host photo on the invite | owner-dated 11/24 | A photo of the host, metadata stripped, visible to anyone with the invite link | `routers/host_photos.py`; deleted with the account, `account.py:92-100` |
| Device time zone for alerts | about 11/27 | The device's time zone, per push subscription | migration 035 |
| Guest import with email and phone | 11/29 (What's new) | Guests' contact details on the host's guest list | `communication.py:592-596` |
| **Per-guest reply links** | 11/29 (#347) | A token per guest; the reply is tied to her entry; the link shows her name | migration 036; `guest_links.py` |
| **Calendar subscription feed** and 9 AM step alarms | 11/29 (#353, #358) | Step and vendor names to calendar services by secret link | `calendar_feed.py`; `CalendarSheet.jsx` |
| **Monday "This week" email** | 11/29 (#353); same daily job | Up to 8 late or due step names to the host via Resend | `host_reminders.py:228-355` |
| Deleting a plan from any signed-in device | 11/28 | Event deletion reaches the server from any device | What's new 11/28 |
| Held reply alerts | 12/1 | Guest name and kind of answer stored until the next alert | migration 037; `host_alerts.py:1-30` |
| What you paid; one receipt total split across shopping lines; deposits count as spent | 12/2 (#441, #445) | Amounts the host types, saved in the event; nothing emailed (it held no receipt images on 12/2; see the next row) | `src/lib/shoppingSpent.js:97-141` |
| **Receipt photos** | merged to `main` 12/12/2026 (#580, merge 068e13445); live that day | A photo of a shopping receipt the host adds, kept with the receipt in the plan. Stored as a re-encoded JPEG with no EXIF or GPS in the private `guest-photos` bucket under `receipts/{event_id}/`. Readable by the plan's studio members and a claimed co-host only, through a 5-minute signed link. Removal rules: P31 | `supabase/migrations/042_receipt_photos.sql`, `043_receipt_photos_grace.sql`; `backend/app/routers/receipt_photos.py`; `backend/scripts/purge_guest_photos.py:49-52` |
| Domain move to events.noguessworksystems.com | 12/2 | Where the app and policies are served; HTTPS enforced through Cloudflare since about 7 PM EST that day (item F, T37) | `HANDOFF.md:37-42`; `backend/app/config.py:44` |

Earlier and still undisclosed: **Split the costs** (11/16). It stores names the host adds, one tap adds guests who said yes, and records who paid what (`hostv2/src/CostSplitSheet.jsx`; `src/lib/costSplit.js:12-13`). Not shipped: offer emails, receipt emails from us, reminder pushes. "Written for you" drafts are built in the browser with no AI and no network call (`src/lib/doItForMe.js`).

## 5. Before you send this (owner, not counsel)

These are facts only the owner can supply or settle. None of them is answered here.

1. ~~Turn on HTTPS enforcement~~ **Done 12/2, about 7 PM EST** (Cloudflare, Always Use HTTPS, HSTS; checked live 12/3). The privacy §4 Cloudflare row is widened in the 12/3 page (T37).
2. ~~Confirm the $49 test's settings~~ **Confirmed 12/2 by the owner:** `PASS_PRICE_TEST_CENTS` and `PASS_PRICE_TEST_SHARE` are not set in Render, so the test is off and everyone pays $39. Still pending: regions (item 3), the purges (item 3) and Stripe receipts (item 4).
3. **Confirmed 12/2 by the owner:** Supabase us-west-2 (Oregon) and Render Oregon (T22, T23); the Render photo-purge and reminder crons exist and run (P25, item C). **The pg_cron purges were not running; they are live since 12/2** (P23, P24, section 6a). The first scheduled runs are verified on the morning of 12/3 via `cron.job_run_details`; this packet stays on hold until that passes.
4. ~~Turn on Stripe receipts; follow up with past buyers~~ **Done:** the owner's later screenshot shows receipt emails for successful payments and refunds both ON (M17). The owner attests (12/2, about 10:35 PM EST) that no host paid while receipts were off, so no buyer went without a receipt.
5. ~~Set Stripe's public support email~~ **Done:** the owner's screenshot of Stripe (Settings → Business → Business details → Public details) shows the support email as events@noguessworksystems.com, matching every policy page. The same screen lists the terms URL as https://events.noguessworksystems.com/hostv2/legal/terms.html and the statement descriptor as NO GUESSWORK SYSTEMS.
6. ~~Payout bank account~~ **Done:** the owner's screenshot (Stripe → Settings → Linked accounts and payouts) shows a business bank account linked as the default for USD payouts. Not a policy fact; account details deliberately not recorded.
7. ~~Decide on `email_stops`~~ **Done:** fixed in code; migration 038 was applied in production on 12/2 (verify true/true/true/0, 9 orphan rows removed). The privacy §5 sentence is now true (item H).

## 6. Corrected on December 3, 2026 — before and after

Factual corrections only, in the pages' existing voice. No commitment, warranty, liability, refund or dispute term was added or changed. Both pages now say **Effective: December 3, 2026**. Source: `TERMS_OF_SERVICE_DRAFT.md` and `PRIVACY_POLICY_DRAFT.md`, built to `hostv2/public/legal/*.html` with `npm run policies:publish`. Each correction is held by `src/lib/__tests__/thePoliciesDescribeTheApp.test.js`, which failed on the 11/20 text and passes on this one.

| Item | Where | Before (11/20) | After (12/3) |
|---|---|---|---|
| A | Terms §4 | "Your **first event of your own** … is free to plan end to end"; the pass is needed for "**any event after your first** one of your own"; "Sample events … never use up the free event." | "Planning is free on every event. Any local, single-day event is free to plan end to end"; the pass list has two reasons (more than one vendor brief; destination or multi-day); "Sample events are for exploring; they are never behind the pass, and the pass is never sold for one." Terms §7: "one vendor-brief loop per event." |
| B | Privacy §4 (AI row); Terms §8 | "under a prompt our server writes — you cannot send a free-form prompt and neither can anyone else"; Terms: "you cannot send a free-form prompt" | Privacy: "For a question you type into **Ask**: your question, as you wrote it, and the figures from your plan needed to answer it, sent to Anthropic. For a document you choose to have read: the document, sent to OpenAI. … The instructions given to the AI are written by our server." Terms: "Their instructions are written by our server, and they are rate-limited; a question you type into Ask is sent to the AI as you wrote it." |
| C | Privacy §3 | "We may email you reminders about your own plans, such as a note the week before your event." | "When your event has a date and a guest count, we email you a short note on Mondays from 18 days before it, with what is late and what is due that week (no note in a week with nothing due), and a reminder a week before your event." |
| D | Privacy §1 (Guests); Terms §6 | "You do not create an account, and we do not set an identity on you." | Privacy: "If the host emailed you the invitation through the app, it carries a link of your own: it shows the name the host saved for you, and your reply is filed under that name on the host's guest list. Anyone you forward that email to holds the same link." Terms §6 says the same to hosts. |
| E | Privacy §1 (Guests, Vendors), §10; Terms §7 | "Guest names and guest dietary details are not in that list"; sensitive fields "never shared with vendors unless the host chooses"; "never guests' details" | "Guest names and contact details are not in that list; the dietary part is counts per diet (for example, "2 gluten-free"), drawn partly from guests' replies," with the same exception stated in the sensitive-data paragraph, the short version and Terms §7. |
| G | Privacy §4 (OpenWeather row) | "The venue's latitude and longitude (never its name) and the event date" | "The venue's ZIP code or town (or the venue's name, if no town was entered), to find it on the map; then its latitude and longitude and the event date" |
| H | Privacy §5 (new bullet) | — (not mentioned) | "**Email stop records:** … we keep the address, the event, and whether it was stopped, so a stop is honored. They are kept until you delete your account or the event. If you've told us to stop plan reminders or offers, we keep just your email address and that choice, even after you delete your account, so we never email you again." True since 12/2/2026: migration 038 is applied in production (item H). Questions 13 and 27 stand. |
| I | Privacy §1, §2; Terms §3, §6 | Sensitive fields "shown only to the host of that event"; "allow only that studio's members to read or change it"; Terms: "let only that studio's members read or change them" | "shown only to the event's host, anyone the host shares the event's studio with, and the event's co-hosts"; "co-hosts the host invited to that one event … can read and change the event but not delete it"; Terms §6: "Co-hosts you invite to an event can read and change that whole event, including guest details and money." |
| R | Privacy §5 (guest replies; guest questions, replies and invitation opens) | Replies: "we intend to delete replies 90 days after the event's date. The routine that does this exists and is run by hand today; it is not yet automatic." Guest activity: "The routine runs nightly where the database's scheduler is turned on; until the owner confirms it is running there, it is run by hand." | Replies: "deleted 90 days after the event's date (or, where the event has no usable date, 90 days after the reply). A nightly job does this." Guest activity: "A nightly job does this." Both true since 12/2/2026 (section 6a). |
| T37 | Privacy §4 (Cloudflare row) | "Cloudflare (Turnstile): When you sign in, your browser's visit to Cloudflare's bot check, including your IP address and browser details" — for "Keeping bots from sending sign-in emails" | "Cloudflare: Every request your browser makes to the app, including your IP address and browser details, as with any site your browser loads; and, when you sign in, your browser's visit to Cloudflare's bot check (Turnstile)" — for "Delivering the app and keeping it secure; keeping bots from sending sign-in emails" |

**Not corrected in the pages, deliberately:** item F needed no text change (HTTPS is now enforced), and the Cloudflare row (T37) is corrected above. The other "Changed" rows in section 3 (P2, P7–P9, P15, P20, P26, P30, T4, T7, T8, T11, T14, T18–T20, T25, T26, T29, T31, T32) and the remaining new recipients in question 26 (calendar services, Google Fonts, the server's Sentry reports) are left for your review; they were outside the owner's 12/3 scope. Question 8 now covers this change too: the pages changed with no in-app notice, because none exists in code.

### 6a. Retention promises untrue from publication (11/20/2026) until 12/2/2026, now fixed

Found 12/2/2026 from the owner's checks of production. The database scheduler (pg_cron) was not enabled, so the two nightly purges the page relies on never ran. The owner enabled pg_cron and scheduled both on 12/2 (about 8:25 PM EST), with migration 039 making the reply purge safe against malformed event dates. A catch-up run deleted **2 guest replies** older than the window and **5 stale device codes**; no guest questions or invitation opens were past the window. The first scheduled runs are checked on the morning of 12/3.

| # | Published promise (privacy §5) | What production did | Status |
|---|---|---|---|
| U2 | Guest questions, replies and invitation opens: deleted 90 days after the event, by a routine that "runs nightly where the database's scheduler is turned on; until the owner confirms it is running there, it is run by hand." | Never ran on a schedule; whether it was ever run by hand is **unknown**. | **Fixed 12/2:** `purge-guest-activity`, nightly 04:15 UTC; nothing was past the window at the catch-up. Page reworded (section 6, row R). |
| U3 | Guest replies: "we intend to delete replies 90 days after the event's date. The routine … is run by hand today." | Never ran on a schedule; whether it was ever run by hand is **unknown**. | **Fixed 12/2:** `purge-rsvps`, nightly 04:00 UTC; the catch-up deleted 2 replies past the window. Page reworded (row R). |
| U4 | The device codes behind invitation-open counts: "kept only for one day's count and deleted after two days." | Deleted only by the same purge (`purge_old_guest_activity`, migration 024:180), so they were kept. | **Fixed 12/2** with U2; the catch-up deleted 5 stale device codes. |

Not on this list, after the owner checked Render: the guest-photo purge and the plan reminders, whose crons exist and run. Questions for you: do U2–U4 need notice to the people affected, beyond correcting the page? Do they change how question 13 (retention) should be answered?

**Receipts (not retention, recorded here for completeness):** Stripe's receipt emails were off for a time; they are on now (M17). The owner attests that no host paid during that time, so no buyer went without a receipt, and nothing is owed to anyone.

## 7. What to send back

1. An answer to each numbered question, or a redline that resolves it.
2. The approved text of all three policies, with a note that they are approved for publication and the date or version you reviewed. We then re-publish with a new effective date (`PUBLISH_CHECKLIST.md`, "Later changes to a published policy").
3. Any change needed to the in-app lines: the first-open analytics notice, the Settings line (T8), "Signing in means you agree to…", the pass sheet's policy links, and the invite footer "How your answer is used."
