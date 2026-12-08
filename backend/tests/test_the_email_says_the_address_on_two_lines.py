"""THE EMAIL SAYS THE ADDRESS ON TWO LINES, AS THE GUEST'S PAGE DOES (owner, 12/8/2026).

The page prints the street line, then "City, ST ZIP" (venueFor.venueLineParts).
outward.place_parts is the server's port of that one split (its parity with the
app is pinned row by row in test_outward_lines.py), and email_frame.where_fact
only lays the two lines out: the fact in the HTML card, in the plain text, and in
the picture the server draws. Made-up places only.
"""
import app.email_card as ec
from app.email_frame import where_fact
from app.invite_email import compose_invite_email, _note_lines
from app.outward import place_line, place_parts

FULL = {"name": "Reed Reunion", "type": "Family Reunion", "date": "2027-12-04", "startTime": "18:00",
        "startTimeSource": "host", "venue": "The Boathouse", "venueKind": "venue", "venueAddress": "9 Dock Rd",
        "venueCity": "Annapolis", "venueState": "MD", "venueZip": "21401", "rsvpCode": "Code123456789012"}
ONE_LINE = "The Boathouse · 9 Dock Rd, Annapolis, MD 21401"


def test_the_parts_are_the_one_line_cut_at_its_town():
    assert place_line(FULL) == ONE_LINE
    assert place_parts(FULL) == ("The Boathouse · 9 Dock Rd", "Annapolis, MD 21401")


def test_a_name_and_a_town_with_no_street():
    ev = {"venue": "The Loft", "venueKind": "venue", "venueCity": "Bowie", "venueState": "MD"}
    assert place_parts(ev) == ("The Loft", "Bowie, MD")
    fact = where_fact(*place_parts(ev))
    assert fact[1].startswith("The Loft<br>") and fact[2] == "The Loft\nBowie, MD"


def test_a_street_with_no_town_is_one_line_with_no_stray_break():
    ev = {"venue": "271 Whitaker Rd", "venueKind": "venue"}
    head, tail = place_parts(ev)
    assert (head, tail) == ("271 Whitaker Rd", "")
    label, html, text = where_fact(head, tail)
    assert "<br>" not in html and "\n" not in text and not text.endswith((",", " "))


def test_no_zip_reads_without_a_dangling_comma():
    ev = {**FULL, "venueZip": ""}
    head, tail = place_parts(ev)
    assert (head, tail) == ("The Boathouse · 9 Dock Rd", "Annapolis, MD")
    _l, html, text = where_fact(head, tail)
    assert text == "The Boathouse, 9 Dock Rd\nAnnapolis, MD" and ", <" not in html and ",<" not in html


def test_nothing_is_no_fact():
    assert place_parts({}) == ("", "")
    assert where_fact(*place_parts({})) is None


def test_the_invite_email_has_the_two_lines_in_html_text_and_card():
    html, text = compose_invite_email(FULL, "", None, "Dana Reed", None)
    assert "Where: The Boathouse, 9 Dock Rd\n       Annapolis, MD 21401\n" in text
    assert "The Boathouse · 9 Dock Rd<br>" in html and "Annapolis, MD\u00a021401</span>" in html
    assert ONE_LINE not in html and "9 Dock Rd, Annapolis" not in html
    where = next(f for f in html.card["facts"] if f["label"] == "Where")
    assert where["lines"] == [["The Boathouse · 9 Dock Rd", False], ["Annapolis, MD 21401", True]]


def test_the_picture_the_server_draws_has_both_lines(monkeypatch):
    from PIL import ImageDraw
    drawn, real = [], ImageDraw.ImageDraw.text
    monkeypatch.setattr(ImageDraw.ImageDraw, "text", lambda self, xy, text, *a, **k: (drawn.append(text), real(self, xy, text, *a, **k))[1])
    html, _t = compose_invite_email(FULL, "", None, "Dana Reed", None)
    ec.draw_card(html.card)
    assert drawn.count("The Boathouse · 9 Dock Rd") == 1 and drawn.count("Annapolis, MD 21401") == 1


def test_a_long_street_and_town_wrap_inside_the_card_and_keep_the_zip():
    ev = {**FULL, "venue": "", "venueAddress": "1200 Constitution Avenue Northwest Suite 400",
          "venueCity": "Upper Marlborough Heights", "venueState": "MD", "venueZip": "20774"}
    html, text = compose_invite_email(ev, "", None, "Dana Reed", None)
    head, tail = place_parts(ev)
    assert head == "1200 Constitution Avenue Northwest Suite 400" and tail == "Upper Marlborough Heights, MD 20774"
    assert tail in text
    ops, h = ec._plan(html.card)
    cell_w = (ec.W - ec.PADX * 2) / len(html.card["facts"])
    drawn = [op for op in ops if op[0] == "at"]
    assert any("20774" in op[1] for op in drawn) and h <= ec.MAX_CARD_H
    for _k, line, _cx, _y, font, _c in drawn:             # every line of every fact sits inside its cell
        assert font.getlength(line) / ec.S <= cell_w - 12, line


def test_a_host_note_that_repeats_the_whole_one_line_address_is_still_dropped():
    html, text = compose_invite_email(FULL, ONE_LINE + "\nSee you there!", None, "Dana Reed", None)
    assert "See you there!" in text
    assert text.count("Annapolis, MD 21401") == 1          # only the fact; the note's repeat is gone
    street_only = _note_lines("The Boathouse\nbring a chair", ("", "", "The Boathouse", ONE_LINE))
    assert street_only == ["bring a chair"]


def test_the_alt_text_stays_one_line_with_the_whole_address():
    html, _text = compose_invite_email(FULL, "", None, "Dana Reed", None, card_url="https://x.test/c.jpg")
    alt = html.split('alt="', 1)[1].split('"', 1)[0]
    assert ONE_LINE in alt.replace("&#x27;", "'") and "\n" not in alt


def test_the_state_and_zip_never_break_apart_in_the_card():
    _l, html, _t = where_fact("42 Elm Ct", "Springfield, VA 22150")
    assert "Springfield, VA 22150</span>" in html            # a narrow cell wraps after the comma, not before the ZIP
    _l, html, _t = where_fact("1 Main St", "Upper Marlborough Heights, MD 20774")
    assert "Upper Marlborough Heights, MD 20774" in html      # a long town still wraps between its words
