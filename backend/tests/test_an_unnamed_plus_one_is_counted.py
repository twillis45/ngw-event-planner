"""A reply that said "a plus-one" with no name is a person (simulator walk, batch 2). Mirrors src/lib/plusOneCount.js."""
from app.going_count import roster_people


def test_an_unnamed_plus_one_is_counted():
    row = {"rsvp": "Yes", "plusOne": "", "plusOneMeal": "Standard"}
    assert roster_people([row]) == 2
    assert roster_people([{**row, "plusOneMeal": "—"}]) == 1
    assert roster_people([{"rsvp": "Yes"}]) == 1
