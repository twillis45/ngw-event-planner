"""ONE LIST OF PUBLIC PLACES (X2, owner 12/22/2026: single source).

outward.py named the public place kinds twice: PUBLIC_PLACE_KINDS and, inside venue_for, a hand-typed
`(?:park|beach)\\s*$`. The ending is now built from PUBLIC_PLACE_KINDS, so a kind added there is read there.
Behavior is unchanged: the cases below pass on both the old and the new code.
"""
import pathlib
import re

import pytest

from app import outward as O

SRC = pathlib.Path(O.__file__).read_text()


@pytest.mark.parametrize("name,public", [
    ("Riverside Park", True), ("Sunset Beach", True), ("riverside park ", True),
    ("Park Plaza Hall", False), ("The Beach House", False), ("Elm Court Hall", False),
])
def test_a_name_ending_in_a_public_place_kind_is_public(name, public):
    assert O.venue_for({"venue": name})["isPublic"] is public


def test_the_ending_is_built_from_the_kinds_not_typed_again():
    assert "park|beach" not in SRC
    for kind in O.PUBLIC_PLACE_KINDS:
        assert re.search(O.PUBLIC_PLACE_ENDING, f"Some {kind}"), kind
    assert not re.search(O.PUBLIC_PLACE_ENDING, "Some hall")
