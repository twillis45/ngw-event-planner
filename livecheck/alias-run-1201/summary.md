# Signed-in real-delivery alias run — Dec 1, 2026 (EST)

Approved by the owner in session ("Yes, steps 1–6 and 8"; the co-host invite, step 7, was skipped until it has its own
guard). Live build 0c3734ce. Every send went only to the owner's own guest test aliases (masked here as g1, g2, g3)
with the host as reply-to; no SMS, no phone numbers, Studio settings and co-host claim blocked throughout. Aliases,
codes, links and the session were runtime-only and deleted after the run.

| Step | Time | Result |
|---|---|---|
| 1. Sign in as the host alias | 04:39 | Signed in. The owner requested the code from their device (04:35); automation never touched Turnstile (its own request was blocked, as expected). Code verified with the app's public auth endpoint (livecheck/signin-code.cjs). |
| 2a. Create the plan | 04:40 | Created and renamed "E2E_TEST_ Alias run". A new account opens on the welcome screen ("Start my event"); the build summary ends on "Open your plan". Only writes to the new plan were allowed. |
| 2b. Walk with 3 guests, send by email | 04:42 → 04:43 | First try held back: the invite's checklist said "The street address · Missing". Set a made-up address (123 Example St, Springfield, VA 22150) on the test plan, then "Send to 3 by email" → "Emailed 3 guests". Guard: 3 sends, each to one alias + host, 0 phones. Path: Your invite · Sent, Replies 0 of 3. |
| 3. Invite emails | 04:43:45 | All 3 arrived, one per alias, subject "You're invited — E2E_TEST_ Alias run", each with its own link (Gmail: Updates tab). |
| 4. Replies | 04:50 | g1 Yes ("You're in"), g2 No (reply recorded; "Change my answer"/"Delete my reply" shown), g3 no answer. Host alert arrived for g1's Yes; none seen for g2's No. |
| 5. Nudge g3 only | 04:51 | "Nudge the one who hasn't replied" → one send, to g3's alias + host, 0 phones. Email arrived 04:51:09 to g3 only (Gmail: Promotions tab). Replies 2 of 3. |
| 6. Post an update | 04:51 | "Posted — it's on every invite." (announcements, no addresses). Shown on g3's invite under "Updates from your host · Dec 1, 4:51 AM". No update email (none expected without a guest opt-in). |
| 7. Co-host invite | — | Skipped (owner's choice; needs its own guard). |
| 8. Cleanup | 04:52 | Test plan deleted (DELETE on the test plan only). In-app sign-out failed (no plans → welcome screen, no account menu); session revoked with the auth logout (204, token then refused 403). |

## Findings
1. **Invite time disagrees with itself.** The email header says "When: Saturday, December 19 · 3:00 PM"; the host's
   note in the same email says "2:00 PM (dinner at 3:00 PM)". The invite page says "2:00 PM, dinner at 3:00 PM".
2. **No host alert for a "No" reply** (g2) within ~2 minutes, while the "Yes" alert came at once. Intended or missing?
3. **The nudge lands in Gmail's Promotions tab**; the invite landed in Updates.
4. **A new account with no plans has no way to sign out in the app** (welcome screen only).
5. Probe fixes, not app bugs: the reply answers are now radio buttons (guest-reply.cjs); a new account starts on the
   welcome screen and its build summary ends on "Open your plan" (signedin-kit.cjs); the invite needs a street address
   before it sends (guests-e2e-signedin.cjs). The "12 coming" head read in this script's log is its old pattern
   catching "12 coming" inside "1 of 12 coming", not an app problem.
