"""EVERY REPLY REACHES THE HOST (owner decisions 12/1/2026, "go with recommendations").

The cap stays: at most one alert per event an hour (a quarter hour on the event
day). Before this, a reply that arrived inside that window was never emailed or
pushed at all; the email said "anything else is waiting in the app", and if no
later reply came, the host never heard of it. Now a held reply is kept, and
  · the NEXT alert names every reply held since the last one; and
  · when no later reply comes, ONE catch-up alert goes out when the window
    ends, still inside the cap.
Fictional names; @example.com addresses; nothing leaves the process.
"""
import sys
import types
import asyncio

if "asyncpg" not in sys.modules:
    _stub = types.ModuleType("asyncpg")
    _stub.Pool = object
    sys.modules["asyncpg"] = _stub

import pytest
import app.host_alerts as ha

HOST_ID = "00000000-0000-0000-0000-0000000000a1"
ROW = {"studio_id": "s1", "name": "Friendsgiving", "alerts": None}


class _Conn:
    async def fetchrow(self, q, *a):
        if "auth.users" in q:
            return {"id": HOST_ID, "email": "casey.host@example.com"}
        return ROW

    async def fetchval(self, q, *a):
        if "rsvp_submissions" in q:
            return 4
        return None


class _Pool:
    def acquire(self):
        class _Ctx:
            async def __aenter__(self): return _Conn()
            async def __aexit__(self, *a): return False
        return _Ctx()


class Clock:
    """The monotonic clock the cap reads, moved by hand; sleeping moves it."""
    def __init__(self): self.t = 10_000.0
    def __call__(self): return self.t


@pytest.fixture
def out(monkeypatch):
    rec = {"email": [], "text": [], "push": []}
    async def fake_email(to, subject, html, text=None, **k):
        rec["email"].append(subject); rec["text"].append(text or "")
        return {"id": "r1"}
    async def fake_push(user_id, payload, transport=None):
        rec["push"].append(payload); return {"sent": 1, "gone": 0, "failed": 0}
    async def gp(): return _Pool()
    clock = Clock()
    async def fake_sleep(s): clock.t += s
    monkeypatch.setattr(ha, "_send_via_resend", fake_email)
    monkeypatch.setattr(ha, "is_email_configured", lambda: True)
    monkeypatch.setattr(ha.web_push, "is_configured", lambda: True)
    monkeypatch.setattr(ha.web_push, "send_to_user", fake_push)
    monkeypatch.setattr(ha, "get_pool", gp)
    monkeypatch.setattr(ha, "_mono", clock)
    monkeypatch.setattr(ha, "_sleep", fake_sleep)
    ha._reset()
    rec["clock"] = clock
    yield rec
    ha._reset()


async def _settle():
    """Let any catch-up the held replies scheduled run to its end."""
    tasks = [t for t in ha._flush_tasks.values() if not t.done()]
    if tasks:
        await asyncio.gather(*tasks)


def test_yes_then_no_in_the_hour_the_next_alert_names_the_no(out):
    async def run():
        await ha.alert_host("ev1", "rsvp", "Ada Pine", "Yes")
        out["clock"].t += 600                                  # ten minutes later, inside the hour
        await ha.alert_host("ev1", "rsvp", "Bo Reed", "No")
        assert out["email"] == ["Ada Pine replied Yes — Friendsgiving"]   # the cap held
        out["clock"].t += 3600                                 # past the hour, another reply
        await ha.alert_host("ev1", "rsvp", "Cy Lane", "Maybe")
    asyncio.run(run())
    assert len(out["email"]) == 2
    assert "Bo Reed replied No" in out["email"][1] and "Cy Lane replied Maybe" in out["email"][1]
    assert "Bo Reed replied No" in out["text"][1] and "Cy Lane replied Maybe" in out["text"][1]
    assert "Bo Reed replied No" in out["push"][1]["title"]


def test_a_held_reply_with_no_later_reply_goes_out_once_the_hour_ends(out):
    async def run():
        await ha.alert_host("ev1", "rsvp", "Ada Pine", "Yes")
        out["clock"].t += 600
        await ha.alert_host("ev1", "rsvp", "Bo Reed", "No")
        await _settle()
    asyncio.run(run())
    assert out["email"] == ["Ada Pine replied Yes — Friendsgiving", "Bo Reed replied No — Friendsgiving"]
    assert [p["title"] for p in out["push"]] == ["Ada Pine replied Yes", "Bo Reed replied No"]
    # The catch-up went out exactly when the hour ended, not before.
    assert out["clock"].t == 10_000.0 + ha.WINDOW_SECONDS


def test_never_more_alerts_than_the_cap_allows(out):
    async def run():
        await ha.alert_host("ev1", "rsvp", "Ada Pine", "Yes")
        for i, who in enumerate(["Bo Reed", "Cy Lane", "Di Moss", "Ed Park"]):
            out["clock"].t += 60
            await ha.alert_host("ev1", "rsvp", who, "Yes" if i % 2 else "No")
        await _settle()
    asyncio.run(run())
    # One alert, then ONE catch-up an hour later naming all four held replies.
    assert len(out["email"]) == 2 and len(out["push"]) == 2
    for who in ("Bo Reed", "Cy Lane", "Di Moss", "Ed Park"):
        assert who in out["text"][1]
    assert out["email"][1] == "4 replies — Friendsgiving"


def test_one_guest_changing_her_answer_is_listed_once_with_the_latest(out):
    async def run():
        await ha.alert_host("ev1", "question", "Ada Pine")
        out["clock"].t += 60
        await ha.alert_host("ev1", "rsvp", "Bo Reed", "Yes")
        out["clock"].t += 60
        await ha.alert_host("ev1", "rsvp", "Bo Reed", "No")
        await _settle()
    asyncio.run(run())
    assert out["email"][1] == "Bo Reed replied No — Friendsgiving"
    assert "replied Yes" not in out["text"][1]


def test_the_event_day_quarter_hour_holds_and_catches_up_the_same_way(out, monkeypatch):
    monkeypatch.setattr(ha, "event_day", lambda *a, **k: True)
    async def run():
        await ha.alert_host("ev1", "rsvp", "Ada Pine", "Yes")
        out["clock"].t += 60
        await ha.alert_host("ev1", "rsvp", "Bo Reed", "No")
        await _settle()
    asyncio.run(run())
    assert len(out["email"]) == 2
    assert out["clock"].t == 10_000.0 + ha.DAY_WINDOW_SECONDS


def test_a_held_reply_survives_a_send_nobody_received(out, monkeypatch):
    async def run():
        await ha.alert_host("ev1", "rsvp", "Ada Pine", "Yes")
        out["clock"].t += 60
        await ha.alert_host("ev1", "rsvp", "Bo Reed", "No")
        # The catch-up reaches nobody (both channels refuse): the hour is given
        # back and Bo's reply is still held for the next alert.
        async def boom(**k): raise RuntimeError("resend down")
        async def no_device(user_id, payload, transport=None): return {"sent": 0, "gone": 0, "failed": 0}
        monkeypatch.setattr(ha, "_send_via_resend", boom)
        monkeypatch.setattr(ha.web_push, "send_to_user", no_device)
        await _settle()
        assert "ev1" not in ha._last_sent
        async def fake_email(to, subject, html, text=None, **k):
            out["email"].append(subject); out["text"].append(text or ""); return {"id": "r2"}
        monkeypatch.setattr(ha, "_send_via_resend", fake_email)
        await ha.alert_host("ev1", "rsvp", "Cy Lane", "Yes")
    asyncio.run(run())
    assert "Bo Reed replied No" in out["text"][-1] and "Cy Lane replied Yes" in out["text"][-1]


def test_a_host_who_turned_alerts_off_gets_no_catch_up(out, monkeypatch):
    async def run():
        await ha.alert_host("ev1", "rsvp", "Ada Pine", "Yes")
        out["clock"].t += 60
        await ha.alert_host("ev1", "rsvp", "Bo Reed", "No")
        ROW["alerts"] = "false"                                 # she turns them off in the hour
        try:
            await _settle()
        finally:
            ROW["alerts"] = None
    asyncio.run(run())
    assert out["email"] == ["Ada Pine replied Yes — Friendsgiving"]


def test_the_email_says_the_next_one_lists_what_comes_in_meanwhile():
    _s, body, text = ha.compose("rsvp", "Ada Pine", "Friendsgiving", "Yes")
    assert "at most one of these an hour" in body
    assert "waiting in the app" not in text
    assert "the next one lists" in text


def test_a_catch_up_a_later_reply_already_covered_does_not_reopen_the_hour(out):
    async def run():
        await ha.alert_host("ev1", "rsvp", "Ada Pine", "Yes")
        out["clock"].t += 60
        await ha.alert_host("ev1", "rsvp", "Bo Reed", "No")      # held; a catch-up is set
        out["clock"].t += ha.WINDOW_SECONDS                     # the hour passes...
        await ha.alert_host("ev1", "rsvp", "Cy Lane", "Yes")    # ...and Cy's alert carries Bo
        stamp = ha._last_sent["ev1"]
        await ha._flush_later("ev1", 0)                         # a stray catch-up firing late
        assert ha._last_sent.get("ev1") == stamp                # Cy's hour still stands
        out["clock"].t += 60
        await ha.alert_host("ev1", "rsvp", "Di Moss", "No")     # so Di is held, not sent...
        assert len(out["email"]) == 2
        assert ha._held["ev1"] == [("rsvp:di moss", "Di Moss replied No")]
        await _settle()                                         # ...until Cy's hour ends
        assert out["clock"].t == stamp + ha.WINDOW_SECONDS
    asyncio.run(run())
    assert out["email"][2] == "Di Moss replied No — Friendsgiving"


# ── held lines survive a restart (owner decision 12/1/2026: "add the table now") ──
class _Table:
    """public.held_host_alerts (migration 037), as the server's statements meet it."""
    def __init__(self, clock): self.rows, self.clock = {}, clock

    def run(self, q, a):
        q = " ".join(q.split())
        if "to_regclass('public.held_host_alerts')" in q:
            return True
        if q.startswith("insert into public.held_host_alerts"):
            ev, kind, who, line = a
            k = (ev, kind, who)
            held_at = self.rows[k]["held_at"] if k in self.rows else self.clock.t
            self.rows[k] = {"event_id": ev, "kind": kind, "who_key": who, "line": line, "held_at": held_at}
            return None
        if q.startswith("delete from public.held_host_alerts where event_id = $1 returning"):
            out = sorted((r for k, r in self.rows.items() if k[0] == a[0]), key=lambda r: r["held_at"])
            for r in out:
                del self.rows[(r["event_id"], r["kind"], r["who_key"])]
            return [dict(r) for r in out]
        if q.startswith("delete from public.held_host_alerts where event_id = $1"):
            for k in [k for k in self.rows if k[0] == a[0]]:
                del self.rows[k]
            return None
        if q.startswith("select exists (select 1 from public.held_host_alerts"):
            return any(k[0] == a[0] for k in self.rows)
        if q.startswith("select event_id, extract(epoch from now() - min(held_at))"):
            first = {}
            for r in self.rows.values():
                first[r["event_id"]] = min(first.get(r["event_id"], r["held_at"]), r["held_at"])
            return [{"event_id": e, "age": self.clock.t - t} for e, t in first.items()]
        raise AssertionError("unexpected statement: " + q)


@pytest.fixture
def table(out, monkeypatch):
    t = _Table(out["clock"])

    class C(_Conn):
        async def fetchval(self, q, *a):
            if "held_host_alerts" in q:
                return t.run(q, a)
            return await super().fetchval(q, *a)
        async def execute(self, q, *a):
            t.run(q, a)
        async def fetch(self, q, *a):
            return t.run(q, a)

    class P:
        def acquire(self):
            class _Ctx:
                async def __aenter__(self): return C()
                async def __aexit__(self, *a): return False
            return _Ctx()
    async def gp(): return P()
    monkeypatch.setattr(ha, "get_pool", gp)
    return t


def _restart():
    """A deploy: everything in the process is gone; the table is not."""
    ha._reset()


def test_a_held_line_is_written_to_the_table(out, table):
    async def run():
        await ha.alert_host("ev1", "rsvp", "Ada Pine", "Yes")
        out["clock"].t += 60
        await ha.alert_host("ev1", "rsvp", "Bo Reed", "No")
        assert [r["line"] for r in table.rows.values()] == ["Bo Reed replied No"]
        _restart()
    asyncio.run(run())


def test_a_restart_inside_the_window_still_delivers_the_held_reply_exactly_once(out, table):
    async def run():
        await ha.alert_host("ev1", "rsvp", "Ada Pine", "Yes")
        out["clock"].t += 600
        await ha.alert_host("ev1", "rsvp", "Bo Reed", "No")     # held, then the server restarts
        _restart()
        out["clock"].t += 60
        await ha.resume_held()                                   # the new process's startup sweep
        await _settle()
        await ha.resume_held()                                   # a second sweep finds nothing left
        await _settle()
    asyncio.run(run())
    assert out["email"] == ["Ada Pine replied Yes — Friendsgiving", "Bo Reed replied No — Friendsgiving"]
    assert table.rows == {}
    # Never before the hour that held it was up: Bo was held at +600, and the
    # last send can only have been earlier, so the window ends no sooner than
    # +600 + 1h. That is when it went.
    assert out["clock"].t == 10_000.0 + 600 + ha.WINDOW_SECONDS


def test_after_a_restart_a_new_reply_inside_the_window_is_held_not_sent(out, table):
    async def run():
        await ha.alert_host("ev1", "rsvp", "Ada Pine", "Yes")
        out["clock"].t += 600
        await ha.alert_host("ev1", "rsvp", "Bo Reed", "No")
        _restart()
        await ha.resume_held()
        out["clock"].t += 60
        await ha.alert_host("ev1", "rsvp", "Cy Lane", "Maybe")  # still inside the hour
        assert out["email"] == ["Ada Pine replied Yes — Friendsgiving"]
        await _settle()
    asyncio.run(run())
    assert len(out["email"]) == 2
    assert "Bo Reed replied No" in out["text"][1] and "Cy Lane replied Maybe" in out["text"][1]


def test_a_window_that_ended_during_the_restart_sends_at_once(out, table):
    async def run():
        await ha.alert_host("ev1", "rsvp", "Ada Pine", "Yes")
        out["clock"].t += 60
        await ha.alert_host("ev1", "rsvp", "Bo Reed", "No")
        _restart()
        out["clock"].t += 2 * ha.WINDOW_SECONDS                 # down for two hours
        before = out["clock"].t
        await ha.resume_held()
        await _settle()
        assert out["clock"].t == before                          # no wait: the hour is long over
    asyncio.run(run())
    assert out["email"][-1] == "Bo Reed replied No — Friendsgiving"


def test_two_processes_never_send_the_same_held_line(out, table):
    async def run():
        await ha.alert_host("ev1", "rsvp", "Ada Pine", "Yes")
        out["clock"].t += 60
        await ha.alert_host("ev1", "rsvp", "Bo Reed", "No")
        old_tasks = list(ha._flush_tasks.values())               # the old instance's timer
        ha._last_sent.clear(); ha._flush_tasks.clear()           # the new instance starts beside it
        await ha.resume_held()
        await asyncio.gather(*old_tasks, *ha._flush_tasks.values())
    asyncio.run(run())
    assert sum("Bo Reed" in s for s in out["email"]) == 1


def test_a_host_who_turned_alerts_off_has_her_held_lines_dropped_at_start(out, table):
    async def run():
        await ha.alert_host("ev1", "rsvp", "Ada Pine", "Yes")
        out["clock"].t += 60
        await ha.alert_host("ev1", "rsvp", "Bo Reed", "No")
        _restart()
        ROW["alerts"] = "false"
        try:
            await ha.resume_held()
            await _settle()
        finally:
            ROW["alerts"] = None
    asyncio.run(run())
    assert out["email"] == ["Ada Pine replied Yes — Friendsgiving"] and table.rows == {}


def test_the_migration_is_server_only_and_safe_to_reapply():
    import pathlib
    sql = (pathlib.Path(__file__).resolve().parents[2] / "supabase/migrations/037_held_host_alerts.sql").read_text()
    assert "create table if not exists public.held_host_alerts" in sql
    assert "primary key (event_id, kind, who_key)" in sql
    assert "enable row level security" in sql
    assert "revoke all on public.held_host_alerts from public, anon, authenticated" in sql
    assert "create policy" not in sql                            # no browser role reads or writes it
    assert "drop trigger if exists held_host_alerts_drop_for_event" in sql
