// ─── WHAT THIS PRODUCT IS CALLED, IN ONE PLACE ───────────────────────────────
//
// The product name was hand-typed 148 times across 22 runtime files. Renaming it
// therefore meant editing 22 files and hoping, which is the same duplication
// class as the diet vocabulary, the guest-count chips and the `anyDiet` predicate
// — a fact with no owner, restated by every consumer.
//
// WHY IT IS BEING RENAMED (host decision 2026-09-23). "Event Boss" is a LIVE
// PRODUCT IN THIS EXACT CATEGORY, not merely a similar company name: Event Boss
// is listed on GetApp UK for 2026 as event-management software for wedding
// planners, venues, decorators and caterers. Shipping under it would put a
// one-person US product under a name a UK competitor already trades on, in the
// same buyer's search results.
//
// "No Guesswork Events" is a sibling of No Guesswork Systems LLC, which the
// owner already operates — so it needs no new entity, and its distinctiveness
// rests on a mark he already uses rather than on a phrase competitors put in
// their marketing copy. It also happens to name what the product actually does:
// this codebase's whole discipline is refusing to state what it has not
// measured, and the name says so.
//
// NOT A LEGAL CLEARANCE. No trademark search was run and none is implied. A
// USPTO search and an attorney's opinion are still required before relying on
// this commercially — nothing here substitutes for that.
//
// TWO FORMS, ON PURPOSE. `full` is the identity: wordmark, splash, welcome, the
// name of a paid pass. `short` is for running prose, where the three-word form
// reads as a corporate insert — "What No Guesswork remembers" is a sentence, and
// "What No Guesswork Events remembers" is a press release. Surfaces pick the one
// that fits; neither is ever re-typed.
// ─── THE DOMAIN, NOW READ FROM THE REGISTRY RATHER THAN GUESSED ─────────────
// RE-MEASURED 2026-10-13 BY RDAP, AND THE OLD METHOD NOTE WAS WRONG ABOUT WHAT
// WAS POSSIBLE. This block used to say "RDAP and WHOIS are both blocked by this
// environment's egress proxy", so the table below was built from DNS resolution
// alone and every row hedged to "likely". `rdap.verisign.com` answered HTTP 200
// from a cloud session on 2026-10-13. Whether it was blocked in September or
// the environment changed is unknown and is NOT claimed here — what matters is
// the standing instruction: TRY RDAP FIRST. It is the registry's own answer;
// DNS resolution is an inference about it.
//
// Why the distinction was never cosmetic: "does not resolve" cannot tell a free
// domain from a registered one parked with no DNS. RDAP can — a 404 means the
// name is not in the registry at all.
//
//   noguessworksystems.com   REGISTERED  ours. DomainRegistry.com LLC,
//                                        expires 2027-02-08, DNS on Cloudflare
//   noguesswork.com          REGISTERED  TAKEN, and identified: Dr Rameck
//                                        Hunt's "The NO GUESSWORK Diet"
//                                        (Penn Medicine Princeton Health)
//   noguessworkevents.com    404 — NOT IN THE REGISTRY. **Genuinely available**,
//                                        not "likely free". The exact-match .com.
//   noguesswork.events       unconfirmed  .events RDAP endpoint would not
//                                        connect — a transport failure, NOT a
//                                        404, so this row is still a guess
//   noguessworkevents.app    unconfirmed  same: .app RDAP unreachable from here
//
// Reproduce (no dig/whois needed, and none are installed):
//   curl -s -o /dev/null -w "%{http_code}" \
//     https://rdap.verisign.com/com/v1/domain/<name>.com
//   200 = registered · 404 = available
//
// STILL NOT A CLEARANCE. A registry record is not a trademark search, and an
// available domain is not a cleared mark. The USPTO search and an attorney's
// opinion below are untouched by any of this.
//
// ─── "NO GUESSWORK" IS IN USE BY SOMEONE ELSE, IN ANOTHER CLASS ─────────────
// Found while answering "is noguesswork.com mine?" — it is not.
//
//   noguesswork.com   Dr Rameck Hunt, "The NO GUESSWORK Diet" (2020),
//                     Penn Medicine Princeton Health — health/publishing.
//                     Uses "NGW" as its own abbreviation.
//
// That is health and publishing, not event software, and trademark rights are
// granted per class — so this is ordinary coexistence, not a conflict. What it
// does mean: the BARE phrase is not ownable broadly, so the identity is
// "No Guesswork Events" and the distinctiveness lives in the full form. `short`
// below stays for running prose inside the product — descriptive use in our own
// copy — and should not become the brand in marketing, a wordmark, or a filing.
//
// A SECOND NAME WAS LISTED HERE AND HAS BEEN REMOVED, which is worth recording
// because the mistake is easy to repeat. noguessworkprep.com appeared in the
// search results for noguesswork.com, and its TITLE was read and written down as
// an established second user — jurisdiction ("US") included, which was never
// checked at all. The site could not be fetched to confirm any of it. All that
// was actually known then is that the domain resolves. RDAP 2026-10-13 upgrades
// that by exactly one notch: the domain IS registered (HTTP 200). It says
// nothing about who holds it, what it sells, or under which jurisdiction — so
// the removal below still stands, and the registry record does not resurrect
// any part of the claim that was struck.
//
// It also would not have mattered if it were true: tutoring is not event
// software, and Hunt alone already establishes that the phrase has other users.
// An unverified claim carrying no decision value is pure downside — this one was
// headed for a conversation with an attorney, where being wrong costs something.
//
// This is a fact for the attorney, not a verdict from here.
//
// ─── WHAT IT WOULD TAKE TO SERVE THE APP FROM A DOMAIN WE OWN ───────────────
// Owning noguessworksystems.com makes `events.noguessworksystems.com` free and
// available today. It is NOT a cheaper change than an apex domain, though, and
// the reason is worth writing down before someone plans around it: a subdomain
// serves at the ROOT of its host, so either option moves the app's base path
// from `/ngw-event-planner/` to `/`.
//
// UPDATE 11/20/2026 (branch domain-move): the move is now a settings change,
// not a code change. The hostv2 build is RELATIVE (vite base './'), its service
// worker derives its own directory at runtime, the CRA root builds with
// `homepage: "."` (its sample-contract URLs already read PUBLIC_URL), and every
// public link the app makes is built from the address it is running at
// (lib/publicAppUrl, lib/policyLinks). The same artifact serves
// twillis45.github.io/ngw-event-planner/ and events.noguessworksystems.com/,
// so setting the custom domain in Pages settings is the whole switch. The
// local preview harness still mounts at /ngw-event-planner/hostv2/
// (hostv2/deployBase.mjs); that path names nothing in the shipped bundle.
// hostv2/test/noHardcodedAppHost.test.mjs keeps the host and path out of
// hostv2/src and src/lib. Backend env and Supabase settings are owner steps.
//
// CONFIRM AT A REGISTRAR BEFORE BUYING. Nothing here is a purchase, a
// reservation, or a clearance, and none of it is a trademark check.
// ─── THE WORDMARK, WHICH IS WHY THIS FIELD EXISTS ───────────────────────────
// The splash screen carves the name in the largest type in the app, across two
// stacked lines. It was hard-coded as "Event" / "Boss" and SURVIVED THE RENAME —
// on the first screen every new user sees, directly above a caps lockup that
// already read from `caps` here. The splash showed both names at once.
//
// THREE GUARDS MISSED IT, each for its own reason, and that is the useful part:
//   · the rename's own gate reads src/App.js, the frozen CRA donor;
//   · the gate written after THAT searched for "Event Boss" and "the Boss" as
//     joined strings, and this one is SPLIT ACROSS TWO ELEMENTS — no substring
//     of the source contains the name;
//   · the e2e dismissed the splash before it could render, to reach the app.
//
// A name assembled at render time is invisible to every search for the name. So
// the wordmark is data here rather than markup there, and the splash reads it.
const WORDMARK = Object.freeze(['No Guesswork', 'Events']);

export const BRAND = Object.freeze({
  full: 'No Guesswork Events',
  short: 'No Guesswork',
  caps: 'NO GUESSWORK EVENTS',
  company: 'No Guesswork Systems LLC',
  // Where a host reaches a person (owner decision, 11/11/2026). One place, so
  // every "email us" in the app names the same inbox.
  support: 'events@noguessworksystems.com',
  // THE PUBLISHED POLICIES (stage 9, LEGAL-1). Each is the https URL of a
  // policy that is LIVE, or null. Nothing links to a policy until its URL is
  // set here: a link to a draft, or to a page that 404s, would tell a buyer
  // terms exist that nobody has agreed to. Sources live in docs/legal/; setting
  // a URL here is the whole wiring (lib/policyLinks). Published 11/20/2026
  // before attorney review (owner ruling); the open questions are in
  // docs/legal/COUNSEL_QUESTIONS_OPEN.md. The pages ship in the same deploy as
  // these URLs (hostv2/public/legal/, built by npm run policies:publish).
  // In-app pages are written relative to the app (`legal/<slug>.html`) and
  // resolved against the address it is running at (lib/policyLinks), so the
  // same build links correctly at both the github.io address and
  // events.noguessworksystems.com (domain move, owner ruling 11/19/2026).
  policies: Object.freeze({
    privacy: 'legal/privacy.html',
    terms:   'legal/terms.html',
    refunds: 'legal/refunds.html',
    // Reporting a security problem (owner, 12/2/2026); also in /.well-known/security.txt.
    security: 'legal/security.html',
  }),
  // Two stacked lines, big type. Joining them with a space must equal `full`,
  // and a test asserts exactly that — the split is a typographic decision, not
  // a second copy of the name.
  wordmark: WORDMARK,
  // The two-line promise under the wordmark on the splash. One place: the splash reads it, and a test holds the
  // PWA manifest's description (public/hostv2-manifest.json, which cannot import this) to the same words.
  tagline: Object.freeze(['the details are ours.', 'the day is yours.']),
});

export default BRAND;
