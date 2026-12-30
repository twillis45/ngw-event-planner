"""AN ALLERGY THE APP KNOWS, THE SERVER SAYS (audit 12/19, G9, safety).

A caterer opening the vendor link was told of no fish or sesame allergy, and a
milk allergy showed as a diet or not at all: the server kept its own, shorter
lists. Every server list is now read against the app's source, so a tag or an
invite answer added there and not here fails. Fictional data only.
"""
import pathlib
import re

import pytest

from app import outward as O
from app.routers import helper_link as hl
from app.routers import vendor_brief as vb

ROOT = pathlib.Path(__file__).resolve().parents[2]
ROWS = (ROOT / "src/lib/dietRows.js").read_text()
OPTIONS = (ROOT / "src/lib/dietOptions.js").read_text()


def _list(src, name):
    body = re.search(rf"export const {name} = Object\.freeze\(\[(.*?)\]\)", src, re.S).group(1)
    return re.findall(r"'([^']*)'", body)


def _answer_tags():
    body = re.search(r"const ANSWER_TAGS = Object\.freeze\(\{(.*?)\}\)", ROWS, re.S).group(1)
    said = {a or b: tag for a, b, tag in re.findall(r"(?:'([^']*)'|(\w+)): '([^']*)'", body)}
    # The celiac entries are built from the one list: read the table's own line for them, so a line gone from the web table fails here.
    built = re.search(r"Object\.fromEntries\(CELIAC_WORDS\.map\(\(w\) => \[w, '([^']*)'\]\)\), \[`\$\{CELIAC_US\} disease`\]: '([^']*)'", body)
    assert built, "dietRows.js ANSWER_TAGS has no celiac line"
    words = _list(OPTIONS, "CELIAC_WORDS")
    return {**said, **{w: built.group(1) for w in words}, f"{words[0]} disease": built.group(2)}


def test_the_server_vocabulary_is_the_apps():
    assert list(O.CELIAC_WORDS) == _list(OPTIONS, "CELIAC_WORDS")
    assert list(O.DIET_TAGS) == _list(ROWS, "DIET_TAGS")
    assert set(O.ALLERGY_TAGS) == set(_list(ROWS, "ALLERGY_TAGS"))
    assert O.ANSWER_TAGS == _answer_tags()
    assert [t for t, _ in O.PHRASE_TAGS] == re.findall(r"^  \['([^']+)', (?:/|new RegExp\()", ROWS, re.M)


@pytest.mark.parametrize("answer", _list(OPTIONS, "ALLERGENS"))
def test_every_invite_allergen_reaches_the_caterer_and_the_helper(answer):
    ev = {"guests": [{"name": "Ana Ruiz", "rsvp": "Yes", "allergens": [answer]}]}
    brief = vb.build_vendor_brief_payload({"id": "v1"}, "e1", ev)
    listed = {k: n for k, n in brief["dietCounts"].items() if ": " not in k}     # celiac rides beside, as its own need
    assert sum(listed.values()) == 1, listed
    assert set(listed) <= set(O.ALLERGY_TAGS), listed
    assert hl.helper_allergy_note(ev).endswith("a guest is allergic")


# Gluten-free the host counts is a diet: "a guest is allergic" must be true.
@pytest.mark.parametrize("tag", [t for t in _list(ROWS, "ALLERGY_TAGS") if t != "Gluten-free"])
def test_every_allergy_the_host_counted_or_typed_reaches_the_helper(tag):
    assert hl.helper_allergy_note({"dietCounts": {tag: 1}}).endswith("a guest is allergic")
    assert hl.helper_allergy_note({"guests": [{"allergens": [tag]}]}).endswith("a guest is allergic")


def test_the_helper_maps_are_the_apps():
    app = (ROOT / "src/lib/doItForMe.js").read_text()
    for name, mine in (("GUEST_ALLERGEN", hl._GUEST_ALLERGEN), ("DIET_ALLERGEN", hl._DIET_ALLERGEN)):
        body = re.search(rf"const {name} = \{{(.*?)\}};", app, re.S).group(1)
        theirs = {a or b: w for a, b, w in re.findall(r"(?:'([^']*)'|(\w+)): '([^']*)'", body)}
        assert theirs == mine, name
