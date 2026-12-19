"""venue_facts.extract_venue_facts: a pure function, HTML text + final URL -> the public facts a venue's page states.

Fixtures under tests/fixtures/venue are written by hand to mimic schema.org JSON-LD, Open Graph tags, tel: and
mailto: links and a visible address block. Nothing here touches the network. The one real page (nizuc.com) is
recorded as facts only in nizuc_facts.json."""
import json
import pathlib

from app.venue_facts import extract_venue_facts

FX = pathlib.Path(__file__).parent / "fixtures" / "venue"


def read(name, url="https://www.example-resort.test/"):
    return extract_venue_facts((FX / name).read_text(encoding="utf-8"), url)


def test_jsonld_hotel_is_read_whole_and_beats_other_sources():
    f = read("hotel_jsonld.html")
    assert f["name"] == "Casa Example Resort & Spa"
    assert f["kind"] == "Hotel"
    assert (f["street"], f["city"], f["region"], f["postcode"], f["country"]) == (
        "Carretera Ejemplo km 12", "Playa Ejemplo", "Quintana Roo", "77500", "MX")
    assert f["phone"] == "+52 984 555 0100"          # as the page states it, not reformatted
    assert f["email"] == "reservas@example-resort.test"
    assert f["sourceHost"] == "www.example-resort.test"
    assert f["found"] == ["name", "address", "phone", "email"]


def test_no_page_prose_is_ever_returned():
    blob = json.dumps(read("hotel_jsonld.html"))
    assert "marketing paragraph" not in blob
    assert "description" not in read("hotel_jsonld.html")


def test_open_graph_address_when_there_is_no_structured_data():
    f = read("og_only.html")
    assert f["name"] == "The Example Hall"
    assert (f["street"], f["city"], f["region"], f["postcode"], f["country"]) == (
        "12 Sample Row", "Exampleton", "Maryland", "21401", "United States")
    assert f["phone"] == "(410) 555-0100"
    assert f["kind"] == ""


def test_visible_address_block_is_kept_as_the_page_says_it_never_split_by_guess():
    f = read("visible_only.html")
    assert f["name"] == "Harbor Room"
    assert f["addressText"] == "1 Wharf Lane, Exampleport, Nova Scotia B0J 1A0, Canada"
    assert f["street"] == "" and f["city"] == ""
    assert f["phone"] == "+19025550123"
    assert f["email"] == "events@harbor-room.test"      # the ?subject is dropped


def test_a_website_graph_with_only_a_phone_gives_name_and_phone_and_no_address():
    f = read("website_only.html")
    assert f["name"] == "Sample Resort & Spa"           # the mixed-case title, not the capitals, no registered mark
    assert f["phone"] == "1-855-555-0142"
    assert f["street"] == f["city"] == f["addressText"] == ""
    assert f["found"] == ["name", "phone"]


def test_a_page_with_nothing_has_no_facts():
    f = read("nothing.html")
    assert f["found"] == []


def test_the_name_falls_back_to_the_title_before_its_tagline():
    f = extract_venue_facts("<title>Hall of Examples | Book now</title>", "https://x.test/")
    assert f["name"] == "Hall of Examples"


def test_a_malformed_ld_block_does_not_break_the_read():
    f = extract_venue_facts('<script type="application/ld+json">{oops</script><meta property="og:site_name" content="Ok Hall">', "https://x.test/")
    assert f["name"] == "Ok Hall"


def test_an_email_that_is_not_one_is_dropped_and_values_are_capped():
    html = '<a href="mailto:not-an-email">x</a><meta property="og:site_name" content="%s">' % ("A" * 500)
    f = extract_venue_facts(html, "https://x.test/")
    assert f["email"] == ""
    assert len(f["name"]) <= 120


def test_the_recorded_nizuc_facts_are_what_the_extractor_returns_for_a_page_shaped_like_it():
    rec = json.loads((FX / "nizuc_facts.json").read_text())
    html = ('<title>Nizuc® Resort &amp; Spa | Award Winning Luxury Resort</title>'
            '<meta property="og:title" content="Nizuc&reg; Resort &amp; Spa | Award Winning Luxury Resort">'
            '<meta property="og:site_name" content="NIZUC Resort &amp; Spa">'
            '<a href="tel:1-855-696-4982">x</a>')
    f = extract_venue_facts(html, "https://www.nizuc.com/")
    assert f["name"] == rec["name"]
    assert f["phone"] == rec["phone"]
    assert f["sourceHost"] == "www.nizuc.com"
    assert f["street"] == f["city"] == f["email"] == ""
