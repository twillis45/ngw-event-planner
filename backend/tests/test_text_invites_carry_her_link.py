# A TEXTED INVITE CARRIES HER OWN LINK TOO (owner GO, 12/5/2026:
# "text-invites-carry-her-link").
#
# Texts open in the host's own Messages app, so the server never sends them:
# the host's app asks once, when a send sheet opens, for the tokens of the
# guests it is about to text, and writes each guest's own link into her text.
# What must hold:
#   · signed in and allowed on the event, or nothing (the access check runs,
#     NON-claiming: asking for links never takes an unowned event);
#   · a token only for a guest on the SAVED event with a phone on her row, so a
#     link goes only where the host can text her (the email rule's twin);
#   · the same token her email carries, made once and reused;
#   · before migration 036 lands: no tokens, the texts keep the shared link;
#   · a guest the saved event doesn't have, or no saved event: no token.
# DB-free, reusing test_per_guest_link's fakes. Made-up names, 555-01XX phones.
import pytest
from fastapi import HTTPException

import app.routers.communication as cm
import test_per_guest_link as T
from test_per_guest_link import env  # noqa: F401  (pytest fixture)

URL = "/api/events/ev1/communication/guest-links"
PHONED = [
    {"id": "g1", "name": "Rosa  Lane", "email": "rosa@example.com", "phone": "(555) 010-0101"},
    {"id": "g2", "name": "Bo Reed", "email": "bo@example.com"},                 # no phone
    {"id": "g3", "name": "Cal Moss", "phone": "555-010-0103"},
]


@pytest.fixture
def texted(env):
    env.db["event"] = {**env.db["event"], "guests": PHONED}
    return env


def ask(env, ids):
    return env.c.post(URL, json={"guest_ids": ids})


def test_each_guest_with_a_phone_on_the_saved_list_gets_her_token(texted):
    r = ask(texted, ["g1", "g3"])
    assert r.status_code == 200
    links = r.json()["links"]
    assert set(links) == {"g1", "g3"}
    assert links["g1"] == texted.db["links"][("ev1", "g1")]
    assert len(links["g1"]) >= 22 and links["g1"] != links["g3"]


def test_a_guest_without_a_phone_or_not_on_the_list_gets_none(texted):
    links = ask(texted, ["g2", "g-unknown", "", "g1"]).json()["links"]
    assert set(links) == {"g1"}
    assert ("ev1", "g2") not in texted.db["links"]


def test_her_text_and_her_email_carry_the_same_token(texted):
    T.invite(texted)                        # emailed first: the token is made
    tok = texted.db["links"][("ev1", "g1")]
    assert ask(texted, ["g1"]).json()["links"]["g1"] == tok
    assert ask(texted, ["g1"]).json()["links"]["g1"] == tok   # and kept
    assert len(texted.db["links"]) == 1


def test_before_the_migration_lands_there_are_no_tokens(texted):
    texted.db["table"] = False
    r = ask(texted, ["g1", "g3"])
    assert r.status_code == 200 and r.json()["links"] == {}


def test_an_unsaved_event_has_no_tokens(texted, monkeypatch):
    orig = T.SendConn.fetchrow
    async def none_for_event(self, q, *a):
        if "from public.events where id=$1" in q:
            return None
        return await orig(self, q, *a)
    monkeypatch.setattr(T.SendConn, "fetchrow", none_for_event)
    r = ask(texted, ["g1"])
    assert r.status_code == 200 and r.json()["links"] == {}


def test_a_stranger_is_refused_and_nothing_is_made(texted, monkeypatch):
    seen = {}
    async def refuse(conn, event_id, principal, claim=True, message=False):
        seen["claim"] = claim
        raise HTTPException(403, "You don't have access to this event.")
    monkeypatch.setattr(cm, "_assert_event_access", refuse)
    assert ask(texted, ["g1"]).status_code == 403
    assert texted.db["links"] == {}
    assert seen["claim"] is False           # asking never claims the event


def test_signed_out_is_refused(texted, monkeypatch):
    async def no_one(*a, **k):
        raise HTTPException(401, "Sign in.")
    monkeypatch.setattr(cm, "require_planner", no_one)
    assert ask(texted, ["g1"]).status_code == 401
    assert texted.db["links"] == {}


def test_the_ask_is_bounded(texted):
    assert ask(texted, ["g1"] * 1001).status_code == 422
    assert ask(texted, []).json()["links"] == {}
