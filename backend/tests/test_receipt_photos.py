"""Receipt photos: keep the photo with the receipt (owner, 12/8/2026).

No network and no database: Storage is a dict, the pool a small fake that answers the
exact queries the routes make. The access rule is the REAL rsvp._assert_event_studio_read,
so "who can read it" is the rule the rest of the app uses, not a copy.
"""
import io
import sys
import types
import uuid

if "asyncpg" not in sys.modules:
    _stub = types.ModuleType("asyncpg")
    _stub.Pool = object
    sys.modules["asyncpg"] = _stub

import pytest
from fastapi import FastAPI, HTTPException
from fastapi.testclient import TestClient
from PIL import Image

import app.routers.receipt_photos as rp

STUDIO = "11111111-2222-3333-4444-555555555555"
OWNER, MEMBER, COHOST, STRANGER = "u-owner", "u-member", "u-cohost", "u-stranger"
EVENT, OTHER_EVENT = "ev-1", "ev-2"


def jpeg_with_exif_and_gps(w=3000, h=2000):
    """A made-up photo carrying EXIF with a GPS block, as a phone camera writes one."""
    img = Image.new("RGB", (w, h), (180, 150, 120))
    exif = Image.Exif()
    exif[0x010F] = "MadeUpPhone Co"                     # Make
    exif[0x0132] = "2026:12:05 10:11:12"                # DateTime
    gps = exif.get_ifd(0x8825)
    gps[1] = "N"; gps[2] = (38.0, 54.0, 12.0); gps[3] = "W"; gps[4] = (77.0, 2.0, 12.0)   # GPS lat/long
    out = io.BytesIO()
    img.save(out, "JPEG", exif=exif.tobytes())
    return out.getvalue()


class Db:
    def __init__(self):
        self.events = {EVENT: STUDIO, OTHER_EVENT: "99999999-0000-0000-0000-000000000000"}
        self.members = {(STUDIO, OWNER), (STUDIO, MEMBER)}
        self.cohosts = {(EVENT, COHOST)}
        self.money = {(EVENT, COHOST)}     # 041 can_money; emptied = the host barred them
        self.roles_041 = True
        self.rows = {}          # storage_path -> {id, event_id}


class Conn:
    def __init__(self, db): self.db = db

    async def fetchval(self, sql, *a):
        if "to_regclass('public.receipt_photos')" in sql: return True
        if "to_regclass('public.event_cohosts')" in sql: return True
        if "select 1 from public.events" in sql: return 1 if a[0] in self.db.events else None
        if "from studio_members" in sql: return 1 if (a[0], a[1]) in self.db.members else None
        if "column_name='can_money'" in sql: return self.db.roles_041
        if "from public.event_cohosts" in sql: return 1 if (a[0], a[1]) in self.db.cohosts else None
        if "count(*) from public.receipt_photos" in sql: return sum(1 for r in self.db.rows.values() if r["event_id"] == a[0])
        raise AssertionError("unexpected fetchval: " + sql)

    async def fetchrow(self, sql, *a):
        if "select can_money from public.event_cohosts" in sql:
            return {"can_money": (a[0], a[1]) in self.db.money} if (a[0], a[1]) in self.db.cohosts else None
        if "select studio_id from public.events" in sql:
            return {"studio_id": self.db.events[a[0]]} if a[0] in self.db.events else None
        if "from public.receipt_photos where event_id" in sql:
            r = self.db.rows.get(a[1])
            return {"id": r["id"], "storage_path": a[1]} if r and r["event_id"] == a[0] else None
        raise AssertionError("unexpected fetchrow: " + sql)

    async def fetch(self, sql, *a):
        if "receipt_photos_due_for_purge" in sql: return list(self.db.due)
        raise AssertionError("unexpected fetch: " + sql)

    async def execute(self, sql, *a):
        if sql.startswith("insert into public.receipt_photos"):
            self.db.rows[a[2]] = {"id": a[0], "event_id": a[1], "bytes": a[3]}
        elif sql.startswith("delete from public.receipt_photos where id=$1"):
            self.db.rows = {p: r for p, r in self.db.rows.items() if r["id"] != a[0]}
        elif sql.startswith("delete from public.receipt_photos where id = any"):
            gone = set(a[0]); self.db.rows = {p: r for p, r in self.db.rows.items() if r["id"] not in gone}
        else:
            raise AssertionError("unexpected execute: " + sql)


@pytest.fixture
def world(monkeypatch):
    db = Db(); db.due = []
    store, signed = {}, []

    async def put(path, data, ctype): store[path] = data; return True
    async def remove(paths):
        for p in paths: store.pop(p, None)
        return True
    async def sign(paths, ttl):
        signed.append((list(paths), ttl))
        return {p: f"https://storage.example/object/sign/guest-photos/{p}?token=t&exp={ttl}" for p in paths if p in store}
    async def planner(authorization=None, x_planner_token=None):
        if not authorization: raise HTTPException(401, "Unauthorized")
        return {"id": authorization, "via": "supabase"}

    class Pool:
        def acquire(self):
            class Ctx:
                async def __aenter__(s): return Conn(db)
                async def __aexit__(s, *a): return False
            return Ctx()
    async def gp(): return Pool()
    counts = {}
    async def bump(conn, key, limit):
        counts[key] = counts.get(key, 0) + 1
        return counts[key] <= limit
    monkeypatch.setattr(rp, "bump", bump)
    monkeypatch.setattr(rp, "_storage_put", put); monkeypatch.setattr(rp, "_storage_remove", remove)
    monkeypatch.setattr(rp, "_storage_sign", sign); monkeypatch.setattr(rp, "require_planner", planner)
    monkeypatch.setattr(rp, "_storage_configured", lambda: True); monkeypatch.setattr(rp, "get_pool", gp)
    app = FastAPI(); app.include_router(rp.router)
    return types.SimpleNamespace(db=db, store=store, signed=signed, counts=counts, c=TestClient(app), monkeypatch=monkeypatch)


def keep(w, who=OWNER, event=EVENT, body=None):
    return w.c.post(f"/api/events/{event}/receipt-photos", content=body if body is not None else jpeg_with_exif_and_gps(),
                    headers={"Authorization": who, "Content-Type": "image/jpeg"})


def test_a_kept_photo_has_no_exif_or_gps_and_is_at_most_1600px(world):
    raw = jpeg_with_exif_and_gps()
    assert b"Exif" in raw and b"MadeUpPhone" in raw                   # the fixture really carries them
    r = keep(world, body=raw)
    assert r.status_code == 200, r.text
    path = r.json()["path"]
    assert path.startswith(f"receipts/{EVENT}/") and path.endswith(".jpg")
    stored = world.store[path]
    assert stored != raw and stored[:3] == b"\xff\xd8\xff"
    assert b"Exif" not in stored and b"MadeUpPhone" not in stored and b"GPS" not in stored
    img = Image.open(io.BytesIO(stored))
    assert len(img.getexif()) == 0 and 0x8825 not in img.getexif()
    assert max(img.size) == rp.STORED_EDGE and img.size == (1600, 1067)
    assert world.db.rows[path]["event_id"] == EVENT                    # the row, not image bytes, is the record


def test_a_small_photo_is_not_enlarged(world):
    out = io.BytesIO(); Image.new("RGB", (800, 600), (1, 2, 3)).save(out, "JPEG")
    path = keep(world, body=out.getvalue()).json()["path"]
    assert Image.open(io.BytesIO(world.store[path])).size == (800, 600)


def test_the_size_cap_refuses_before_and_after_reading(world):
    world.monkeypatch.setattr(rp, "PHOTO_MAX_BYTES", 1000)
    r = keep(world)
    assert r.status_code == 413 and world.store == {} and world.db.rows == {}


def test_an_upload_with_no_content_length_is_never_held_past_the_cap(world):
    """A chunked body has no Content-Length to check; the cap must still hold."""
    world.monkeypatch.setattr(rp, "PHOTO_MAX_BYTES", 1000)
    def gen():
        for _ in range(50):
            yield b"x" * 100
    r = world.c.post(f"/api/events/{EVENT}/receipt-photos", content=gen(),
                     headers={"Authorization": OWNER, "Content-Type": "image/jpeg"})
    assert r.status_code == 413 and world.store == {} and world.db.rows == {}


def test_uploads_are_rate_limited_per_user_on_their_own_key(world):
    world.monkeypatch.setattr(rp, "UPLOADS_PER_USER_PER_DAY", 2)
    assert keep(world).status_code == 200 and keep(world).status_code == 200
    r = keep(world)
    assert r.status_code == 429 and "tomorrow" in r.json()["detail"]
    assert len(world.store) == 2                                  # the refused one stored nothing
    assert keep(world, who=MEMBER).status_code == 200             # another user has their own count
    assert set(world.counts) == {f"receipt_keep:user:{OWNER}", f"receipt_keep:user:{MEMBER}"}


def test_the_sweep_grace_is_seven_days(world):
    assert rp.SWEEP_GRACE_HOURS == 168


def test_a_file_that_is_not_a_photo_is_refused(world):
    r = keep(world, body=b"%PDF-1.4 not a photo at all")
    assert r.status_code == 415 and world.store == {}


def test_a_plan_keeps_at_most_so_many(world):
    world.monkeypatch.setattr(rp, "PER_PLAN_MAX", 2)
    assert keep(world).status_code == 200 and keep(world).status_code == 200
    assert keep(world).status_code == 409 and len(world.store) == 2


def test_a_plan_that_is_not_saved_cannot_keep_a_photo(world):
    world.db.events.pop(EVENT)
    r = keep(world)
    assert r.status_code == 409 and world.store == {}


def test_who_can_read_it_is_who_can_read_the_plan(world):
    path = keep(world, OWNER).json()["path"]
    def url(who, event=EVENT, p=path):
        return world.c.get(f"/api/events/{event}/receipt-photos/url", params={"path": p}, headers={"Authorization": who})
    assert url(OWNER).status_code == 200                    # the studio's owner
    assert url(MEMBER).status_code == 200                   # a member of the plan's studio
    assert url(COHOST).status_code == 200                   # a claimed co-host of THIS plan
    assert url(STRANGER).status_code == 403                 # anyone else, signed in or not
    assert world.c.get(f"/api/events/{EVENT}/receipt-photos/url", params={"path": path}).status_code == 401
    # a co-host of this plan has nothing on another plan
    assert keep(world, COHOST, event=OTHER_EVENT).status_code == 403


def test_a_stranger_cannot_add_or_remove(world):
    path = keep(world, OWNER).json()["path"]
    assert keep(world, STRANGER).status_code == 403
    r = world.c.delete(f"/api/events/{EVENT}/receipt-photos", params={"path": path}, headers={"Authorization": STRANGER})
    assert r.status_code == 403 and path in world.store and path in world.db.rows
    assert len(world.store) == 1                            # the stranger's upload stored nothing


def test_a_path_is_only_signed_for_the_plan_it_belongs_to(world):
    world.db.members.add((world.db.events[OTHER_EVENT], STRANGER))     # a host of ANOTHER plan
    path = keep(world, OWNER).json()["path"]
    r = world.c.get(f"/api/events/{OTHER_EVENT}/receipt-photos/url", params={"path": path}, headers={"Authorization": STRANGER})
    assert r.status_code == 404 and world.signed == []
    forged = f"receipts/{EVENT}/{uuid.uuid4()}.jpg"
    r = world.c.get(f"/api/events/{EVENT}/receipt-photos/url", params={"path": forged}, headers={"Authorization": OWNER})
    assert r.status_code == 404                              # a path the server never kept


def test_the_signed_url_is_short_lived_and_never_kept(world):
    path = keep(world).json()["path"]
    r = world.c.get(f"/api/events/{EVENT}/receipt-photos/url", params={"path": path}, headers={"Authorization": OWNER})
    assert r.status_code == 200
    assert r.json()["expires_in"] == rp.SIGNED_URL_TTL_SECONDS <= 300
    assert world.signed == [([path], rp.SIGNED_URL_TTL_SECONDS)]
    assert f"exp={rp.SIGNED_URL_TTL_SECONDS}" in r.json()["url"]
    assert "token=" not in repr(world.db.rows)               # no URL is stored anywhere server-side


def test_remove_photo_deletes_the_file_and_its_row(world):
    path = keep(world).json()["path"]
    r = world.c.delete(f"/api/events/{EVENT}/receipt-photos", params={"path": path}, headers={"Authorization": OWNER})
    assert r.status_code == 200
    assert path not in world.store and path not in world.db.rows
    again = world.c.get(f"/api/events/{EVENT}/receipt-photos/url", params={"path": path}, headers={"Authorization": OWNER})
    assert again.status_code == 404


def test_the_sweep_removes_the_files_it_is_told_are_due_and_then_their_rows(world):
    a = keep(world).json()["path"]; b = keep(world).json()["path"]
    world.db.due = [{"id": world.db.rows[a]["id"], "storage_path": a}]
    assert world.c and __import__("asyncio").run(rp.purge_receipt_photos(48)) == 1
    assert a not in world.store and a not in world.db.rows
    assert b in world.store and b in world.db.rows           # not due: untouched


def test_a_storage_failure_keeps_the_rows_for_the_next_run(world):
    a = keep(world).json()["path"]
    world.db.due = [{"id": world.db.rows[a]["id"], "storage_path": a}]
    async def refuse(paths): return False
    world.monkeypatch.setattr(rp, "_storage_remove", refuse)
    with pytest.raises(RuntimeError):
        __import__("asyncio").run(rp.purge_receipt_photos(48))
    assert a in world.db.rows


def test_no_storage_is_a_plain_503_and_nothing_is_stored(world):
    world.monkeypatch.setattr(rp, "_storage_configured", lambda: False)
    r = keep(world)
    assert r.status_code == 503 and "can't be kept" in r.json()["detail"]


def test_unauthenticated_is_401(world):
    r = world.c.post(f"/api/events/{EVENT}/receipt-photos", content=b"x")
    assert r.status_code == 401


def test_the_log_names_the_plan_and_a_size_never_the_photo(world, caplog):
    import logging
    caplog.set_level(logging.DEBUG)
    keep(world)
    text = "\n".join(r.getMessage() for r in caplog.records if r.name.startswith("ngw"))
    assert "receipt_photo" in text and "outcome=kept" in text
    assert "MadeUpPhone" not in text and "Exif" not in text


def _three_routes(w, who, path):
    u = f"/api/events/{EVENT}/receipt-photos"
    h = {"Authorization": who}
    return [keep(w, who).status_code,
            w.c.get(u + "/url", params={"path": path}, headers=h).status_code,
            w.c.delete(u, params={"path": path}, headers=h).status_code]


@pytest.mark.parametrize("state", ["barred", "before_041"])
def test_a_cohost_kept_out_of_money_cannot_see_add_or_remove_a_receipt(world, state):
    """Audit 12/19, BG1: the route asked only whether they could read the plan."""
    path = keep(world).json()["path"]
    if state == "barred":
        world.db.money.clear()
    else:
        world.db.roles_041 = False             # not knowable: refuse, like messaging
    assert _three_routes(world, COHOST, path) == [403, 403, 403]
    said = keep(world, COHOST).json()["detail"]
    assert said == ("The host keeps receipts and payments for themselves on this plan." if state == "barred"
                    else "You don't have access to this event.")
    assert list(world.store) == [path] and len(world.db.rows) == 1
    assert _three_routes(world, MEMBER, path) == [200, 200, 200]      # the studio is never asked
