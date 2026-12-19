# API route inventory (SEC-4, for the independent tester)

Generated from the code by `backend/scripts/route_inventory.py`; do not edit by hand.
`backend/tests/test_protected_routes_sweep.py` fails when this file differs from the routes
the app serves, so it matches the commit it was committed in. Hand the tester this file
from the SHA under test.

- **gate** names the check the route's own code calls (`require_planner` is a signed-in
  Supabase user; `require_admin` an admin role; `require_fee_planner` a signed-in planner
  with the fee feature; the webhook entries verify a provider signature).
- **public** routes take no sign-in on purpose. The reason names what stands in for it,
  usually an unguessable code or token in the path or body.

148 method-and-path pairs: 92 gated, 56 public.

| Method | Path | Access | Source |
|---|---|---|---|
| DELETE | `/api/account` | gate: require_planner | `app/routers/account.py delete_account()` |
| GET | `/api/admin/audit` | gate: require_admin | `app/routers/admin.py list_audit()` |
| POST | `/api/admin/audit` | gate: require_admin | `app/routers/admin.py record_audit()` |
| GET | `/api/admin/errors` | gate: require_admin | `app/routers/admin.py list_errors()` |
| GET | `/api/admin/intelligence` | gate: require_admin | `app/routers/admin.py intelligence()` |
| GET | `/api/admin/invitations` | gate: require_admin | `app/routers/admin.py list_invitations()` |
| POST | `/api/admin/invitations/{invitation_id}/revoke` | gate: require_admin | `app/routers/admin.py revoke_invitation()` |
| GET | `/api/admin/kas/{kind}` | gate: require_admin | `app/routers/kas.py list_kas()` |
| POST | `/api/admin/kas/{kind}` | gate: require_admin | `app/routers/kas.py upsert_kas()` |
| GET | `/api/admin/kcrs` | gate: require_admin | `app/routers/kcr.py list_kcrs()` |
| POST | `/api/admin/kcrs` | gate: require_admin | `app/routers/kcr.py upsert_kcrs()` |
| GET | `/api/admin/metrics/activation` | gate: require_admin | `app/routers/admin.py metrics_activation()` |
| GET | `/api/admin/metrics/posthog/breakdown` | gate: require_admin | `app/routers/admin.py posthog_breakdown()` |
| GET | `/api/admin/metrics/posthog/funnel` | gate: require_admin | `app/routers/admin.py posthog_funnel()` |
| GET | `/api/admin/metrics/posthog/status` | gate: require_admin | `app/routers/admin.py posthog_status()` |
| GET | `/api/admin/research/evidence` | gate: require_admin | `app/routers/research.py list_evidence()` |
| GET | `/api/admin/research/findings` | gate: require_admin | `app/routers/research.py list_findings()` |
| GET | `/api/admin/research/observations` | gate: require_admin | `app/routers/research.py list_observations()` |
| PATCH | `/api/admin/research/observations/{obs_id}` | gate: require_admin | `app/routers/research.py update_observation_status()` |
| GET | `/api/admin/research/runs` | gate: require_admin | `app/routers/research.py list_runs()` |
| POST | `/api/admin/research/runs` | gate: require_admin | `app/routers/research.py create_run()` |
| DELETE | `/api/admin/research/runs/{run_id}` | gate: require_admin | `app/routers/research.py cancel_run()` |
| GET | `/api/admin/research/runs/{run_id}` | gate: require_admin | `app/routers/research.py get_run()` |
| POST | `/api/admin/research/runs/{run_id}/providers/{provider_id}/retry` | gate: require_admin | `app/routers/research.py retry_provider()` |
| POST | `/api/admin/research/runs/{run_id}/start` | gate: require_admin | `app/routers/research.py start_run()` |
| GET | `/api/admin/triage` | gate: require_admin | `app/routers/admin.py triage()` |
| GET | `/api/admin/users` | gate: require_admin | `app/routers/admin.py search_users()` |
| GET | `/api/admin/users/{user_id}` | gate: require_admin | `app/routers/admin.py get_user()` |
| GET | `/api/admin/users/{user_id}/notes` | gate: require_admin | `app/routers/admin.py list_notes()` |
| POST | `/api/admin/users/{user_id}/notes` | gate: require_admin | `app/routers/admin.py create_note()` |
| GET | `/api/admin/whoami` | gate: require_admin | `app/routers/admin.py whoami()` |
| GET | `/api/admin/workspaces` | gate: require_admin | `app/routers/admin.py search_workspaces()` |
| GET | `/api/admin/workspaces/{workspace_id}` | gate: require_admin | `app/routers/admin.py get_workspace()` |
| POST | `/api/ai/extract-document` | gate: require_planner | `app/routers/ai.py extract_document()` |
| POST | `/api/ai/feature` | gate: require_planner | `app/routers/ai.py ai_feature()` |
| POST | `/api/ai/orchestrate` | gate: require_planner | `app/routers/ai.py orchestrate()` |
| POST | `/api/ai/parse-receipt` | gate: require_planner | `app/routers/ai.py parse_receipt()` |
| POST | `/api/ai/parse-vendor-reply` | gate: require_planner | `app/routers/ai.py parse_vendor_reply()` |
| GET | `/api/ai/status` | public: config presence only | `app/routers/ai.py ai_status()` |
| GET | `/api/capabilities` | public: booleans only (is X configured) — never a secret | `app/main.py capabilities()` |
| POST | `/api/cohosts/claim` | gate: require_planner | `app/routers/cohosts.py claim_cohost_invites()` |
| GET | `/api/docusign/callback` | public: OAuth return leg — carries DocuSign's code, not our auth | `app/routers/docusign.py docusign_callback()` |
| GET | `/api/docusign/connect` | public: OAuth entry — redirects to DocuSign | `app/routers/docusign.py docusign_connect()` |
| GET | `/api/docusign/envelope/{envelope_id}` | gate: require_planner | `app/routers/docusign.py envelope_status()` |
| POST | `/api/docusign/send-envelope` | gate: require_planner | `app/routers/docusign.py send_envelope()` |
| GET | `/api/docusign/status` | public: config presence only | `app/routers/docusign.py docusign_status()` |
| POST | `/api/docusign/webhook` | public: log-only; must add HMAC before any state change | `app/routers/docusign.py docusign_webhook()` |
| GET | `/api/events/{event_id}/announcements` | gate: require_planner | `app/routers/announcements.py list_announcements()` |
| POST | `/api/events/{event_id}/announcements` | gate: require_planner | `app/routers/announcements.py post_announcement()` |
| DELETE | `/api/events/{event_id}/announcements/{announcement_id}` | gate: require_planner | `app/routers/announcements.py remove_announcement()` |
| GET | `/api/events/{event_id}/cohosts` | gate: require_planner | `app/routers/cohosts.py list_cohosts()` |
| POST | `/api/events/{event_id}/cohosts` | gate: require_planner | `app/routers/cohosts.py invite_cohost()` |
| GET | `/api/events/{event_id}/cohosts/me` | gate: require_planner | `app/routers/cohosts.py my_cohost_roles()` |
| DELETE | `/api/events/{event_id}/cohosts/{cohost_id}` | gate: require_planner | `app/routers/cohosts.py remove_cohost()` |
| PATCH | `/api/events/{event_id}/cohosts/{cohost_id}` | gate: require_planner | `app/routers/cohosts.py set_cohost_roles()` |
| GET | `/api/events/{event_id}/communication/channels` | gate: require_planner | `app/routers/communication.py list_channels()` |
| POST | `/api/events/{event_id}/communication/channels/ensure` | gate: require_planner | `app/routers/communication.py ensure_channels()` |
| GET | `/api/events/{event_id}/communication/channels/{channel_type}/messages` | gate: require_planner | `app/routers/communication.py list_messages()` |
| POST | `/api/events/{event_id}/communication/channels/{channel_type}/messages` | gate: require_planner | `app/routers/communication.py create_message()` |
| POST | `/api/events/{event_id}/communication/channels/{channel_type}/read` | gate: require_planner | `app/routers/communication.py mark_read()` |
| POST | `/api/events/{event_id}/communication/guest-links` | gate: require_planner | `app/routers/communication.py guest_links_for_texts()` |
| DELETE | `/api/events/{event_id}/communication/messages/{message_id}` | gate: require_planner | `app/routers/communication.py delete_message()` |
| PATCH | `/api/events/{event_id}/communication/messages/{message_id}` | gate: require_planner | `app/routers/communication.py update_message()` |
| DELETE | `/api/events/{event_id}/communication/messages/{message_id}/pin` | gate: require_planner | `app/routers/communication.py unpin_message()` |
| POST | `/api/events/{event_id}/communication/messages/{message_id}/pin` | gate: require_planner | `app/routers/communication.py pin_message()` |
| POST | `/api/events/{event_id}/communication/messages/{message_id}/portal-respond` | public: portal_token in body is the credential | `app/routers/communication.py portal_respond()` |
| GET | `/api/events/{event_id}/communication/sent` | gate: require_planner | `app/routers/communication.py list_sent()` |
| GET | `/api/events/{event_id}/guest-photos` | gate: require_planner | `app/routers/guest_photos.py host_list_photos()` |
| DELETE | `/api/events/{event_id}/guest-photos/{photo_id}` | gate: require_planner | `app/routers/guest_photos.py host_delete_photo()` |
| POST | `/api/events/{event_id}/guest-photos/{photo_id}/approve` | gate: require_planner | `app/routers/guest_photos.py host_approve_photo()` |
| POST | `/api/events/{event_id}/guest-photos/{photo_id}/hide` | gate: require_planner | `app/routers/guest_photos.py host_hide_photo()` |
| POST | `/api/events/{event_id}/guest-photos/{photo_id}/sharing` | gate: require_planner | `app/routers/guest_photos.py host_photo_sharing()` |
| GET | `/api/events/{event_id}/guest-threads` | gate: require_planner | `app/routers/guest_messages.py host_list_threads()` |
| GET | `/api/events/{event_id}/guest-threads/{thread_id}` | gate: require_planner | `app/routers/guest_messages.py host_get_thread()` |
| POST | `/api/events/{event_id}/guest-threads/{thread_id}/block` | gate: require_planner | `app/routers/guest_messages.py host_block()` |
| POST | `/api/events/{event_id}/guest-threads/{thread_id}/reply` | gate: require_planner | `app/routers/guest_messages.py host_reply()` |
| GET | `/api/events/{event_id}/helper-confirmations` | gate: require_planner | `app/routers/helper_link.py list_helper_confirmations()` |
| POST | `/api/events/{event_id}/helper-links` | gate: require_planner | `app/routers/helper_link.py mint_helper_link()` |
| POST | `/api/events/{event_id}/helper-links/email` | gate: require_planner | `app/routers/helper_link.py email_helper_job()` |
| POST | `/api/events/{event_id}/invite-card` | gate: require_planner | `app/routers/invite_cards.py upload_invite_card()` |
| GET | `/api/events/{event_id}/invite-opens` | gate: require_planner | `app/routers/guest_messages.py host_invite_opens()` |
| DELETE | `/api/events/{event_id}/receipt-photos` | gate: require_planner | `app/routers/receipt_photos.py remove_receipt_photo()` |
| POST | `/api/events/{event_id}/receipt-photos` | gate: require_planner | `app/routers/receipt_photos.py keep_receipt_photo()` |
| GET | `/api/events/{event_id}/receipt-photos/url` | gate: require_planner | `app/routers/receipt_photos.py receipt_photo_url()` |
| GET | `/api/events/{event_id}/rsvps` | gate: require_planner | `app/routers/rsvp.py list_rsvps()` |
| POST | `/api/events/{event_id}/vendor-brief-links` | gate: require_planner | `app/routers/vendor_brief.py mint_vendor_brief_link()` |
| GET | `/api/events/{event_id}/vendor-confirmations` | gate: require_planner | `app/routers/vendor_brief.py list_vendor_confirmations()` |
| POST | `/api/fares/search` | public: host-started fare search; spends OUR Duffel quota, bounded by a per-address per-minute cap and FARES_DAILY_CAP (app/routers/fares.py) | `app/routers/fares.py fares_search()` |
| GET | `/api/fares/status` | public: config presence only | `app/routers/fares.py fares_status()` |
| GET | `/api/food-prices` | public: public BLS averages, cached per region+month; spends OUR BLS quota | `app/routers/food_prices.py food_price_factor()` |
| GET | `/api/food-prices/status` | public: config presence only | `app/routers/food_prices.py food_prices_status()` |
| DELETE | `/api/host-photo` | gate: require_planner | `app/routers/host_photos.py remove_host_photo()` |
| GET | `/api/host-photo` | gate: require_planner | `app/routers/host_photos.py my_host_photo()` |
| POST | `/api/host-photo` | gate: require_planner | `app/routers/host_photos.py upload_host_photo()` |
| GET | `/api/lodging/results` | public: https Airbnb/Vrbo search pages only, same safe_get hop check (no SSRF) | `app/routers/lodging.py results()` |
| GET | `/api/lodging/unfurl` | public: https Airbnb/Vrbo listing hosts only, every redirect hop re-checked by safe_get (no SSRF) | `app/routers/lodging.py unfurl()` |
| GET | `/api/public/announcements/{rsvp_code}` | public: the invite's host updates: body and time only, resolved from the code | `app/routers/announcements.py public_announcements()` |
| GET | `/api/public/calendar/{code}.ics` | public: calendar subscription feed; long host-minted code is the credential; dates and step names only | `app/routers/calendar_feed.py public_calendar_feed()` |
| GET | `/api/public/email-card/{token}` | public: the picture at the top of an email; by its own 128-bit random token only (32 hex, strict shape), never by event id; what that email already says | `app/routers/email_cards.py public_email_card()` |
| GET | `/api/public/email/stop/{token}` | public: shows a button only; no state change | `app/routers/communication.py email_stop_page()` |
| POST | `/api/public/email/stop/{token}` | public: stop host emails about one event to one address; the emailed-link token (031 email_stops), same page whether or not it matched | `app/routers/communication.py email_stop()` |
| GET | `/api/public/family/{code}` | public: read-only family link; long host-minted code is the credential; allow-listed plan (no guest names, money, contacts or codes) | `app/routers/family_view.py public_family_view()` |
| GET | `/api/public/helper/{code}` | public: helper code in path is the credential | `app/routers/helper_link.py public_helper()` |
| POST | `/api/public/helper/{code}/answer` | public: helper code is the credential | `app/routers/helper_link.py public_helper_answer()` |
| GET | `/api/public/host-photo/{rsvp_code}` | public: the host's own opt-in photo on her invite; by the long invite code only, never by event or studio id | `app/routers/host_photos.py public_host_photo()` |
| GET | `/api/public/invite-card/{rsvp_code}` | public: the invitation picture for the invite email; by the long invite code only, the facts the invite page already shows | `app/routers/invite_cards.py public_invite_card()` |
| GET | `/api/public/invite/{rsvp_code}` | public: guest-facing; code is the credential | `app/routers/rsvp.py public_invite()` |
| POST | `/api/public/invite/{rsvp_code}/opened` | public: invite code; records an open only for a device key already identified by a reply or a question | `app/routers/guest_messages.py invite_opened()` |
| GET | `/api/public/photos/{rsvp_code}` | public: host-APPROVED photos only, for invite holders; no names | `app/routers/guest_photos.py guest_approved_photos()` |
| POST | `/api/public/photos/{rsvp_code}` | public: guest upload; code + device key header; after the event only | `app/routers/guest_photos.py guest_upload_photo()` |
| POST | `/api/public/photos/{rsvp_code}/mine` | public: guest's own photos; code + device key in body | `app/routers/guest_photos.py guest_my_photos()` |
| POST | `/api/public/photos/{rsvp_code}/privacy` | public: guest's own photos' share switch; code + device key in body | `app/routers/guest_photos.py guest_set_privacy()` |
| POST | `/api/public/photos/{rsvp_code}/{photo_id}/delete` | public: guest's own photo; code + device key in body | `app/routers/guest_photos.py guest_delete_photo()` |
| GET | `/api/public/questions/unsubscribe/{token}` | public: shows a button only; no state change | `app/routers/guest_messages.py stop_emails_page()` |
| POST | `/api/public/questions/unsubscribe/{token}` | public: stop reply emails; the thread's emailed-link token (024 guest_token) | `app/routers/guest_messages.py stop_emails()` |
| POST | `/api/public/questions/{rsvp_code}/ask` | public: guest's own thread; code + device key in body | `app/routers/guest_messages.py guest_ask()` |
| POST | `/api/public/questions/{rsvp_code}/delete` | public: guest's own thread; code + device key in body | `app/routers/guest_messages.py guest_delete()` |
| POST | `/api/public/questions/{rsvp_code}/email` | public: guest's own thread; code + device key in body | `app/routers/guest_messages.py guest_email()` |
| POST | `/api/public/questions/{rsvp_code}/mine` | public: guest's own thread; code + device key in body | `app/routers/guest_messages.py guest_thread_mine()` |
| POST | `/api/public/rsvp/{rsvp_code}` | public: guest-facing; code is the credential | `app/routers/rsvp.py public_rsvp()` |
| POST | `/api/public/rsvp/{rsvp_code}/mine` | public: guest's own reply; code + device key in body | `app/routers/rsvp.py public_rsvp_mine()` |
| POST | `/api/public/rsvp/{rsvp_code}/withdraw` | public: guest's own reply; code + device key in body | `app/routers/rsvp.py public_rsvp_withdraw()` |
| GET | `/api/public/vendor-brief/{code}` | public: brief code in path is the credential | `app/routers/vendor_brief.py public_vendor_brief()` |
| POST | `/api/public/vendor-brief/{code}/confirm` | public: brief code is the credential | `app/routers/vendor_brief.py public_vendor_brief_confirm()` |
| GET | `/api/push/public-key` | public: the VAPID public key, public by design; no data, no writes | `app/routers/push.py public_key()` |
| DELETE | `/api/push/subscribe` | gate: require_planner | `app/routers/push.py unsubscribe()` |
| POST | `/api/push/subscribe` | gate: require_planner | `app/routers/push.py subscribe()` |
| GET | `/api/relay/{path:path}` | public: PostHog relay: fixed upstream, no data of ours; the browser already sent these to PostHog directly | `app/routers/analytics_relay.py relay()` |
| POST | `/api/relay/{path:path}` | public: PostHog relay: fixed upstream, 1 MB cap, cookies and auth stripped (test_analytics_relay) | `app/routers/analytics_relay.py relay()` |
| POST | `/api/resend-webhook` | gate: _verify_resend_signature | `app/main.py resend_webhook()` |
| POST | `/api/shopping/instacart-cart` | public: builds a shopping-list link from the body, stores nothing; spends OUR Instacart key | `app/routers/instacart.py instacart_cart()` |
| GET | `/api/shopping/instacart/status` | public: config presence only | `app/routers/instacart.py instacart_status()` |
| GET | `/api/shopping/kroger/locations` | public: public store locations; spends OUR Kroger client credentials | `app/routers/kroger.py kroger_locations()` |
| POST | `/api/shopping/kroger/search-list` | public: public product prices; records a price observation insert-if-absent (never overwrites); list capped at 80; spends OUR Kroger client credentials | `app/routers/kroger.py kroger_search_list()` |
| GET | `/api/shopping/kroger/status` | public: config presence only | `app/routers/kroger.py kroger_status()` |
| POST | `/api/stripe/create-checkout-session` | gate: require_fee_planner | `app/routers/stripe_payments.py create_checkout_session()` |
| POST | `/api/stripe/create-pass-session` | gate: require_planner | `app/routers/stripe_payments.py create_pass_session()` |
| GET | `/api/stripe/pass` | gate: require_planner | `app/routers/stripe_payments.py get_pass()` |
| GET | `/api/stripe/status` | public: config presence only | `app/routers/stripe_payments.py stripe_status()` |
| GET | `/api/stripe/verify-session` | gate: require_planner | `app/routers/stripe_payments.py verify_session()` |
| POST | `/api/stripe/webhook` | gate: stripe.Webhook.construct_event | `app/routers/stripe_payments.py stripe_webhook()` |
| POST | `/api/venue/read` | public: host-pasted venue page read: one https URL, every SSRF guard in app/venue_read.py, fixed facts back, nothing stored or logged, 10 reads a minute per caller address and 8 in flight (app/routers/venue.py) | `app/routers/venue.py read_venue_page()` |
| GET | `/api/weather/geocode` | public: public reference data; spends OUR OpenWeather quota | `app/routers/weather.py geocode()` |
| GET | `/api/weather/onecall` | public: public reference data; spends OUR OpenWeather quota | `app/routers/weather.py onecall()` |
| GET | `/api/weather/status` | public: config presence only | `app/routers/weather.py weather_status()` |
| POST | `/api/webhooks/relay` | gate: require_planner | `app/routers/webhooks.py relay_webhook()` |
| GET | `/api/webhooks/status` | public: config presence only | `app/routers/webhooks.py webhook_status()` |
| GET | `/health` | public: liveness probe — no data, no writes | `app/main.py health()` |
