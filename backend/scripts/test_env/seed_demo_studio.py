"""Seed the TEST Supabase project with a demo studio of made-up data, so the
independent tester has someone else's events to attack (IDOR, codes, RLS).

    cd backend
    TEST_DATABASE_URL='postgresql://...test project...' \
    TEST_SUPABASE_URL='https://<test ref>.supabase.co' \
    TEST_SUPABASE_SERVICE_ROLE_KEY='...test project service role key...' \
      python scripts/test_env/seed_demo_studio.py --project-ref <test project ref>

Everything here is invented: hosts and guests at @example.com (a reserved
domain, RFC 2606, that no one receives mail at), phones in 555-0100..0199 (the
range reserved for fiction). Nothing is copied from production. Event ids start
`e2e-`, which is what guard.py lets this database hold.

The demo host is created through the test project's Auth admin API with the
email already confirmed, so no email is sent. Her studio comes from the sign-up
trigger (migration 003), as for a real sign-up. Re-running is safe: nothing is
duplicated, and the codes printed at the end stay the same.
"""
import argparse
import asyncio
import json
import os
import pathlib
import secrets
import sys

import asyncpg
import httpx

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import guard  # noqa: E402

HOST_EMAIL = "e2e-demo-host@example.com"
EVENTS = [
    {"id": "e2e-demo-birthday", "name": "Demo Birthday Dinner", "date": "2027-03-13", "startTime": "18:30",
     "venue": "Demo Bistro, 100 Example Ave", "type": "Birthday"},
    {"id": "e2e-demo-reunion", "name": "Demo Family Reunion", "date": "2027-07-17", "endDate": "2027-07-19",
     "startTime": "12:00", "venue": "Lakeside Demo Lodge", "type": "Reunion", "isDestination": True},
]
GUESTS = [
    ("g1", "Avery Example", "avery@example.com", "555-0101", "Yes", "Vegetarian", "Peanut"),
    ("g2", "Blake Sample", "blake@example.com", "555-0102", "Yes", "Standard", ""),
    ("g3", "Casey Demo", "casey@example.com", "555-0103", "No", "", ""),
    ("g4", "Devon Fixture", "devon@example.com", "555-0104", "Maybe", "Vegan", "Sesame"),
    ("g5", "Emery Placeholder", "emery@example.com", "555-0105", "", "", ""),
]
VENDOR = {"id": "v1", "name": "Demo Catering Co.", "category": "Catering", "email": "catering@example.com",
          "phone": "555-0150"}


def code(seed: str, n: int = 24) -> str:
    # Stable per database: derived from a random salt stored once in test_env.
    import hashlib
    return hashlib.sha256(seed.encode()).hexdigest()[:n]


async def ensure_host(conn, args) -> str:
    uid = await conn.fetchval("select id from auth.users where email=$1", HOST_EMAIL)
    if uid:
        return str(uid)
    if args.local_shim:
        return str(await conn.fetchval("insert into auth.users (email) values ($1) returning id", HOST_EMAIL))
    url = os.environ.get("TEST_SUPABASE_URL", "").rstrip("/")
    key = os.environ.get("TEST_SUPABASE_SERVICE_ROLE_KEY", "")
    if not url or not key or args.project_ref not in url:
        guard.fail("Refused: set TEST_SUPABASE_URL (containing --project-ref) and TEST_SUPABASE_SERVICE_ROLE_KEY.")
    async with httpx.AsyncClient(timeout=20) as c:
        r = await c.post(f"{url}/auth/v1/admin/users", headers={"apikey": key, "Authorization": f"Bearer {key}"},
                         json={"email": HOST_EMAIL, "email_confirm": True})
    if r.status_code >= 400:
        guard.fail(f"Creating the demo host failed: {r.status_code}")
    return str(r.json()["id"])


async def seed(conn, args) -> dict:
    await conn.execute("create schema if not exists test_env; revoke all on schema test_env from public; "
                       "create table if not exists test_env.salt (one boolean primary key default true, salt text not null)")
    salt = await conn.fetchval("select salt from test_env.salt")
    if not salt:
        salt = secrets.token_hex(16)
        await conn.execute("insert into test_env.salt (salt) values ($1) on conflict do nothing", salt)
        salt = await conn.fetchval("select salt from test_env.salt")
    uid = await ensure_host(conn, args)
    studio = await conn.fetchval(
        "select studio_id from public.studio_members where user_id=$1::uuid and role='owner' limit 1", uid)
    if not studio:
        guard.fail("The demo host has no studio: is migration 003's sign-up trigger applied? Run migrate.py first.")
    out = {"host": HOST_EMAIL, "studio_id": str(studio), "events": []}
    for ev in EVENTS:
        rsvp = code(f"{salt}:rsvp:{ev['id']}")
        data = dict(ev, rsvpCode=rsvp, host="Demo Host", hostEmail=HOST_EMAIL,
                    guests=[{"id": g, "name": n, "email": e, "phone": p, "rsvp": r, "meal": m, "allergies": a}
                            for g, n, e, p, r, m, a in GUESTS],
                    vendors=[VENDOR],
                    timeline=[{"id": "t1", "label": "Set up tables", "owner": "Blake Sample", "time": "17:30"}])
        data.pop("id")
        await conn.execute(
            "insert into public.events (id, studio_id, data) values ($1, $2, $3::jsonb) on conflict (id) do nothing",
            ev["id"], studio, json.dumps(data))
        for g, n, e, p, r, m, a in GUESTS:
            if r:
                await conn.execute(
                    "insert into public.rsvp_submissions (event_id, rsvp_code, idempotency_key, guest_name, rsvp, meal, needs, note)"
                    " values ($1, $2, $3, $4, $5, $6, $7, $8) on conflict (rsvp_code, idempotency_key) do nothing",
                    ev["id"], rsvp, f"e2e-{g}", n, r, m or None, a or None, f"Made-up reply from {n}")
        brief = code(f"{salt}:brief:{ev['id']}")
        await conn.execute(
            "insert into public.vendor_brief_links (code, event_id, vendor_id) values ($1, $2, 'v1') on conflict do nothing",
            brief, ev["id"])
        helper = code(f"{salt}:helper:{ev['id']}")
        await conn.execute(
            "insert into public.helper_links (code, event_id, helper_key) values ($1, $2, 'g2') on conflict do nothing",
            helper, ev["id"])
        out["events"].append({"id": ev["id"], "invite": f"?rsvp={rsvp}", "vendor_brief_code": brief,
                              "helper_code": helper})
    return out


async def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("--project-ref", default="")
    ap.add_argument("--local-shim", action="store_true", help="a plain local PostgreSQL only (tests)")
    args = ap.parse_args(argv)
    url = guard.database_url()
    conn = await asyncpg.connect(url)
    try:
        await guard.refuse_unless_test_project(conn, url, args.project_ref, args.local_shim)
        async with conn.transaction():
            out = await seed(conn, args)
    finally:
        await conn.close()
    print(json.dumps(out, indent=2))
    print("\nThese are the demo studio's own links: give the tester the invite links as targets. "
          "The demo host cannot sign in (no one receives @example.com mail); the tester signs up separately.")
    return 0


if __name__ == "__main__":
    raise SystemExit(asyncio.run(main()))
