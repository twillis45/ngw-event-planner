"""What every outward surface says about the event, read ONE way (audit 2, lane E).

The 11/22/2026 audit found the place line built four ways (the host's app:
name · street, City, ST ZIP; the remote invite and the family page: name and
town; the helper page and email, the vendor brief and the invite email: the
name alone), a multi-day event printed as its first day, the host's name
missing wherever the event spells it `host`, and the vendor brief reading only
the host's stored diet tallies while her guests' replies sat beside them.

The app answers each of these with one reader:
  where        src/lib/venueFor.js formatVenueAddress
  which days   src/lib/doItForMe.js fmtLongSpan
  who hosts    src/lib/hostNameFor.js hostNameFor (no profile on the server)
  which diets  src/lib/dietRows.js dietCountsFor

The pages a guest, helper, vendor or relative opens run those readers in the
browser. The emails are composed here, so this module is their server copy, a
line-for-line port. The two are held together by one fixture
(src/lib/__tests__/fixtures/outwardLines.fixture.json): the app's test and
tests/test_outward_lines.py both read it. PURE; no I/O.
"""
import re
import unicodedata
from datetime import date as _date
from .email_frame import is_solemn

# ── who hosts (hostNameFor) ──────────────────────────────────────────────────


def _clean(v) -> str:
    return str(v).strip() if v is not None else ""


# An address is not a name (nye25 root H, 12/16/2026; #134, #142, #143): the
# host's account address stood in for her name on the guest page, the emails'
# signature and the vendor page. Skipped here, as in hostNameFor.js; with no
# other source, '' (never the address, never a guess).
_ADDRESS = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")


def _name_only(v) -> str:
    s = _clean(v)
    return "" if _ADDRESS.match(s) else s


def _names_only(v) -> str:
    # A host line kept as a list is held to the same rule one entry at a time:
    # addresses dropped, the names joined as the host line reads (hostNameFor.js).
    if isinstance(v, (list, tuple)):
        return " & ".join(n for n in (_name_only(x) for x in v) if n)
    return _name_only(v)


def host_name_for(ev: dict) -> str:
    ev = ev or {}
    return _names_only(ev.get("hostName")) or _names_only(ev.get("hostNames")) or _names_only(ev.get("host"))


# A host with no name (owner's invite, 11/24/2026). The app signs "Your host"
# when her profile has no name (HostShellV2 author_name), and the invite email
# took its first word as her first name: "Only Your sees your reply." This is
# the one reader every outbound template asks; '' means "say your host".
_NO_NAME = re.compile(r"^(?:(?:your|the|our|my|a)\s+)?host$|^your$", re.I)


def real_host_name(*candidates) -> str:
    """The first candidate that names a person, as a guest should read it; ''
    when none does. Callers pass the profile's name (the sender) first, then the
    event's host line (host_name_for): with no name on the profile the email
    reads "Only Rosa sees your reply.", not "your host" (owner ruling, 11/24/2026)."""
    for v in candidates:
        s = " ".join(str(v or "").split())
        if s and not _NO_NAME.match(s) and not _ADDRESS.match(s):
            return s
    return ""


# ── which days (fmtLongDate / spanEnd / fmtLongSpan) ─────────────────────────
_WD = ("Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday")
_MO = ("January", "February", "March", "April", "May", "June", "July", "August", "September",
       "October", "November", "December")
_ISO = re.compile(r"^\d{4}-\d{2}-\d{2}$")


def long_date(iso) -> str:
    """"Sunday, July 7"; '' when unreadable."""
    try:
        y, m, d = (int(x) for x in str(iso or "").split("-"))
        day = _date(y, m, d)
    except (ValueError, TypeError):
        return ""
    return f"{_WD[day.weekday()]}, {_MO[m - 1]} {d}"


def span_end(ev: dict):
    start = str(ev.get("date"))[:10] if ev.get("date") else None
    if not start:
        return None
    end = str(ev.get("endDate"))[:10] if ev.get("endDate") else None
    return end if end and _ISO.match(end) and end > start else start


def event_days(ev: dict) -> str:
    """"Monday, December 13 – Wednesday, December 15", or the one day."""
    ev = ev or {}
    start = long_date(ev.get("date"))
    if not start:
        return ""
    end = span_end(ev) or ""
    return f"{start} – {long_date(end)}" if end and end != str(ev.get("date"))[:10] else start


# ── what time (eventWhen.parseStartMinutes / eventClock / eventTimeLine) ─────
# ONE TIME LINE (real-delivery run 12/1/2026, live 0c3734ce): creation stores
# the time as she said it ("3:00 PM"), the time field stores "15:00", and the
# invite email read only the second, so its card printed "3:00 PM" under a note
# that said "2:00 PM (dinner at 3:00 PM)". This is the app's reader, ported.
_START = re.compile(r"^\s*(\d{1,2}):(\d{2})\s*(am|pm)?", re.I)
_ANCHOR_HOUR = {"morning": 10, "afternoon": 15, "evening": 18, "night": 19, "late": 20}


def parse_start_minutes(s):
    """"18:30" | "6:30 PM" | "7:00pm" → minutes from midnight; None when unreadable."""
    m = _START.match(str(s or ""))
    if not m:
        return None
    h, mm, ap = int(m.group(1)), int(m.group(2)), (m.group(3) or "").lower()
    if ap == "pm" and h < 12:
        h += 12
    if ap == "am" and h == 12:
        h = 0
    if h > 23 or mm > 59:
        return None
    return h * 60 + mm


def clock_label12(minutes: int) -> str:
    h, m = divmod(int(minutes), 60)
    h %= 24
    return f"{(h % 12) or 12}:{m:02d} {'PM' if h >= 12 else 'AM'}"


# ── called off (src/lib/calledOff.js, owner-approved words 1/1/2027) ─────────
_TRIP = re.compile(r"trip", re.I)
_WEDDING_OR_WORK = re.compile(r"wedding|elopement|vow renewal|board meeting|conference|client dinner|team retreat", re.I)


def off_words(data: dict):
    """{"words": hers} when the plan is called off; None while it is on."""
    off = (data or {}).get("calledOff")
    return {"words": str(off.get("words") or "").strip()[:500]} if isinstance(off, dict) else None


def occasion_word(data: dict) -> str:
    kind = str((data or {}).get("type") or "")
    if is_solemn(kind, (data or {}).get("name")):
        return "gathering"
    if _TRIP.search(kind):
        return "trip"
    return "event" if _WEDDING_OR_WORK.search(kind) else "party"


def off_reply_line(data: dict) -> str:
    return f"This {occasion_word(data)} is off, so there's no need to reply."


def time_line(ev: dict) -> str:
    """What a guest is told about when (eventWhen.eventTimeLine): arrival, and
    the meal's hour for a meal-centered event (owner ruling 11/23/2026, cause
    5); the bucket when only a bucket is hers; '' when the hour is the app's
    own guess (startTimeSource 'derived') or unreadable."""
    ev = ev or {}
    derived = str(ev.get("startTimeSource") or "") == "derived"
    typed = None if derived else parse_start_minutes(ev.get("startTime"))
    if typed is not None:
        # Number(event.arrivalLeadMin) in the app: a numeric string counts too.
        try:
            lead = float(ev.get("arrivalLeadMin"))
        except (TypeError, ValueError):
            lead = 0
        lead = int(lead + 0.5) if lead > 0 and lead != float("inf") else 0
        if ev.get("startTimeMeans") == "serve" and lead:
            return f"{clock_label12(max(0, typed - lead))}, dinner at {clock_label12(typed)}"
        return clock_label12(typed)
    tod = str(ev.get("timeOfDay") or "").strip()
    if tod and tod.lower() in _ANCHOR_HOUR:
        return tod[:1].upper() + tod[1:].lower()
    return ""


# ── where (cityText + venueFor) ──────────────────────────────────────────────
STATE_FULL = {
    "AL": "Alabama", "AK": "Alaska", "AZ": "Arizona", "AR": "Arkansas", "CA": "California", "CO": "Colorado",
    "CT": "Connecticut", "DE": "Delaware", "DC": "District of Columbia", "FL": "Florida", "GA": "Georgia",
    "HI": "Hawaii", "ID": "Idaho", "IL": "Illinois", "IN": "Indiana", "IA": "Iowa", "KS": "Kansas",
    "KY": "Kentucky", "LA": "Louisiana", "ME": "Maine", "MD": "Maryland", "MA": "Massachusetts",
    "MI": "Michigan", "MN": "Minnesota", "MS": "Mississippi", "MO": "Missouri", "MT": "Montana",
    "NE": "Nebraska", "NV": "Nevada", "NH": "New Hampshire", "NJ": "New Jersey", "NM": "New Mexico",
    "NY": "New York", "NC": "North Carolina", "ND": "North Dakota", "OH": "Ohio", "OK": "Oklahoma",
    "OR": "Oregon", "PA": "Pennsylvania", "RI": "Rhode Island", "SC": "South Carolina", "SD": "South Dakota",
    "TN": "Tennessee", "TX": "Texas", "UT": "Utah", "VT": "Vermont", "VA": "Virginia", "WA": "Washington",
    "WV": "West Virginia", "WI": "Wisconsin", "WY": "Wyoming",
}
_STATES = set(STATE_FULL)
_STATE_BY_NAME = {v.lower(): k for k, v in STATE_FULL.items()}

# The state slot of "City, ST" is src/lib/cityText.js readState (position "end",
# a comma before the state), ported for the one place the server reads it. The
# forms are the same: a full name or a code in any case, the territories, the AP
# forms ("Penn.", "Calif.") and the dotted letters AP writes ("N.Y.", "D.C.").
# After a comma a code that is also a word ("in", "or") counts too. "M.D." is a
# doctor, not Maryland: dotted letters count only for the codes in _AP_DOTTED.
_TERRITORIES = {
    "puerto rico": "PR", "guam": "GU", "virgin islands": "VI", "u.s. virgin islands": "VI",
    "american samoa": "AS", "northern mariana islands": "MP",
}
_NAME_KEY = {re.sub(r"[.\s]", "", k): v for k, v in {**_STATE_BY_NAME, **_TERRITORIES}.items()}
_AP_FORMS = {
    "ala": "AL", "ariz": "AZ", "ark": "AR", "calif": "CA", "colo": "CO", "conn": "CT", "del": "DE",
    "fla": "FL", "ill": "IL", "ind": "IN", "kan": "KS", "kans": "KS", "mass": "MA", "mich": "MI",
    "minn": "MN", "miss": "MS", "mont": "MT", "neb": "NE", "nebr": "NE", "nev": "NV", "okla": "OK",
    "ore": "OR", "penn": "PA", "tenn": "TN", "tex": "TX", "wash": "WA", "wis": "WI", "wisc": "WI",
    "wyo": "WY", "wva": "WV",
}
_AP_DOTTED = {"dc", "nh", "nj", "nm", "ny", "nc", "nd", "ri", "sc", "sd", "wva"}
_TERRITORY_CODES = set(_TERRITORIES.values())


def _state_after_comma(raw):
    """The state code a whole "City, <raw>" slot names, or None."""
    raw = raw.strip()
    key = re.sub(r"[.\s]", "", raw.lower())
    if key in _NAME_KEY:
        return _NAME_KEY[key]
    if re.search(r"\s", raw):  # only a full name may span words
        return None
    dotted = bool(re.search(r"[A-Za-z]\.", re.sub(r"\.$", "", raw)))
    if key in _AP_FORMS:
        return None if dotted and key != "wva" else _AP_FORMS[key]
    code = key.upper()
    if len(key) != 2 or (code not in _STATES and code not in _TERRITORY_CODES):
        return None
    return code if not dotted or key in _AP_DOTTED else None

_STREET_LINE = re.compile(
    r"^\d{1,6}[a-z]?\s+(?:[a-z0-9.'-]+\s+){0,4}(st|street|rd|road|ave|avenue|blvd|boulevard|ln|lane|dr|drive|way|"
    r"ct|court|pl|place|pkwy|parkway|hwy|highway|cir|circle|ter|terrace|trl|trail|pike|sq|square)\b\.?", re.I)
_HOME_WORD = r"(?:back\s?yard|yard|home|house|place|garden|apartment|condo)"
_HOME_NAME = re.compile(
    r"^(?:at\s+)?(?:home|back\s?yard|"
    r"(?:(?:my|our)\s+)?(?:[a-z][\w.-]*(?:\s+(?:and|&)\s+[a-z][\w.-]*)?['’]s\s+)" + _HOME_WORD + "|"
    r"(?:my|our)\s+" + _HOME_WORD + "|"
    r"the\s+(?:back\s?yard|yard|house|home))$", re.I)
_OLD_HOME_GUESS = re.compile(r"backyard|house|home|yard|place|garden", re.I)


def _plausible_city(v) -> bool:
    s = _clean(v)
    return bool(s) and len(s) <= 48 and not re.search(r"\d", s) and not re.search(r"[—–]", s)


def _parse_location(v):
    s = _clean(v)
    if not s:
        return None
    z = re.match(r"^(\d{5})(-\d{4})?$", s)
    if z:
        return {"zip": z.group(1)}
    if re.search(r"\d", s) or re.search(r"[—–]", s) or len(s) > 60:
        return None
    m = re.match(r"^([^,]+),\s*(.+)$", s)
    if not m:
        return None
    city, state_raw = m.group(1).strip(), m.group(2).strip()
    if not _plausible_city(city):
        return None
    state = _state_after_comma(state_raw)
    return {"city": city, "state": state} if state else None


def _split_trailing_place(v):
    s = _clean(v)
    if not s:
        return None
    dash = re.match(r"^(.*\S)\s+[—–-]\s+([^—–]+)$", s)
    if dash:
        p = _parse_location(dash.group(2))
        if p and p.get("state"):
            return {"name": dash.group(1).strip(), "city": p["city"], "state": p["state"]}
    parts = [p.strip() for p in s.split(",") if p.strip()]
    if len(parts) >= 3:
        p = _parse_location(", ".join(parts[-2:]))
        if p and p.get("state"):
            return {"name": ", ".join(parts[:-2]), "city": p["city"], "state": p["state"]}
    return None


def _carries(line: str, part: str) -> bool:
    return bool(part) and bool(re.search(r"(^|[\s,])" + re.escape(part) + r"(?=$|[\s,.])", line, re.I))


def _join_town(city, state, zip_):
    cs = f"{city}, {state}" if city and state else (city or state or "")
    return " ".join(x for x in (cs, zip_) if x)


def _with_missing_parts(line, city, state, zip_):
    out = str(line).strip()
    if city and not _carries(out, city):
        out += f", {city}"
    if state and not _carries(out, state) and not _carries(out, STATE_FULL.get(state, "")):
        out += f", {state}"
    if zip_ and not _carries(out, zip_):
        out += f" {zip_}"
    return out


def _zip_of(ev, address):
    z = _clean(ev.get("venueZip"))
    if re.match(r"^\d{5}$", z):
        return z
    c = _clean(ev.get("venueCity"))
    if re.match(r"^\d{5}$", c):
        return c
    a = str(address or "")
    m = re.search(r"(?:^|[\s,])(\d{5})(?:-\d{4})?\s*$", a)
    return m.group(1) if m and re.search(r"[a-z]", a[:m.start()], re.I) else ""


# The kinds a host can answer (venueFor.js VENUE_KINDS; stored values only). A public place is the host's third
# answer on the picker, stored as a venue she confirmed plus `venuePublic` (venueFor.js VENUE_KINDS 'public').
VENUE_KINDS = ("home", "venue")
# venueFor.js KIND_WORDS, the entries that decide whether a NAME is a park or a beach: the earlier kinds win
# ("Park Hyatt" is a hotel, "Beach Grill" a restaurant), and PUBLIC_PLACE_KINDS is the 'public' entry's placeKinds.
_KIND_WORDS = (
    ("courthouse", re.compile(r"\b(courthouse|city hall|registry office|county clerk)\b", re.I)),
    ("restaurant", re.compile(r"\b(olive garden|yard house|restaurant|bistro|grill|kitchen|cafe|trattoria|steakhouse|tavern|brasserie|osteria|diner|eatery|cantina|taqueria|pizzeria|chophouse|supper club|ale\s?house)\b|\bcafé(?![\w])", re.I)),
    ("bar", re.compile(r"\b(bar|pub|brewery|brewing|taproom|winery|lounge|beer garden)\b", re.I)),
    ("hotel", re.compile(r"\b(hotel|resort|marriott|hilton|hyatt|westin|sheraton)\b", re.I)),
    ("hall", re.compile(r"\b(hall|ballroom|banquet|salon|salón|clubhouse|community center|civic center|parish)\b", re.I)),
    ("park", re.compile(r"\b(park|pavilion)\b", re.I)),
    ("beach", re.compile(r"\b(beach|coast|shore)\b", re.I)),
)
PUBLIC_PLACE_KINDS = ("park", "beach")
_BOOKED = ("Confirmed", "Booked", "Paid", "Deposit Paid", "Contracted")   # workstreams.js BOOKED_STATUSES


def venue_for(ev: dict) -> dict:
    """venueFor, the parts the outward lines read: name, isHome, kindState, address,
    fullAddress, townLine, displayLine."""
    ev = ev or {}
    raw = _clean(ev.get("venue"))
    # THE TOWN ALONE (venueFor.js): a venue field that only repeats a town on the record names no venue.
    town_alone = next((t for t in (_clean(ev.get(k)) for k in ("venueCity", "city", "cityHeard")) if t and t.lower() == raw.lower()), None)
    name_is_place = ({"city": town_alone} if town_alone else _parse_location(raw)) if raw else None
    tail = None
    if not name_is_place and raw:
        parts = [p.strip() for p in raw.split(",") if p.strip()]
        if len(parts) >= 3:
            tail = _parse_location(", ".join(parts[-2:]))
    dash = None
    if not name_is_place and not tail and raw and re.search(r"\s[—–-]\s", raw):
        dash = _split_trailing_place(raw)
    if name_is_place:
        name = ""
    elif tail:
        name = ", ".join([p.strip() for p in raw.split(",") if p.strip()][:-2])
    else:
        name = raw
    stale = (ev.get("venueKind") == "home" and not ev.get("venueConfirmed") and bool(raw)
             and bool(_OLD_HOME_GUESS.search(raw)) and not _HOME_NAME.match(" ".join(raw.split())))
    # THE KIND IS ASKED, NEVER ASSUMED (owner ruling 12/20/2026; venueFor.js is the one reader, this is its port):
    # a host_event with no kind and no name is UNANSWERED, not home. A name with no kind reads as a venue.
    said = ev.get("venueKind") if ev.get("venueKind") in VENUE_KINDS else None
    kind = "venue" if stale else (said or ("venue" if name else None))
    is_home = kind == "home"
    kind_state = "unanswered" if not kind else ("answered" if said and ev.get("venueConfirmed") and not stale else "inferred")
    from_name = name_is_place or tail or dash
    city = next((_clean(x) for x in (ev.get("venueCity"), ev.get("city")) if _plausible_city(x)), "") \
        or (_clean(from_name.get("city")) if from_name else "") \
        or (_clean(ev.get("cityHeard")) if _plausible_city(ev.get("cityHeard")) else "")   # the town she typed (venueFor.js)
    state = _clean(ev.get("venueState") or ev.get("state")) or (_clean(from_name.get("state")) if from_name else "")
    street = _clean(ev.get("venueStreet"))
    name_is_street = bool(name) and bool(_STREET_LINE.match(name))
    address = _clean(ev.get("venueAddress")) or (
        ", ".join(x for x in (street, _join_town(city, state, _clean(ev.get("venueZip")))) if x) if street
        else (name if name_is_street else ""))
    zip_ = _zip_of(ev, address)
    # Outside the US (venueFor.js): a country on the record, read only when no US state or ZIP is, with its region.
    # The country's NAME is the one the host's app saved (venueCountryName); no table is kept here.
    country = "" if (state or zip_) else _clean(ev.get("venueCountry")).upper()
    country = "" if country == "US" else country
    if country:
        town = ", ".join(x for x in (city, _clean(ev.get("venueRegion")), _clean(ev.get("venueCountryName"))) if x)
    else:
        town = _join_town(city, state, zip_)
    full = _with_missing_parts(address, city, state, zip_) if address else ""

    def zip_tail(x):     # the ZIP wherever it is known (owner's invite, 11/24/2026)
        return f"{x} {zip_}" if zip_ and not _carries(x, zip_) else x
    if name_is_street:
        line = full
    elif name:
        alone = not full and (dash or (_carries(name, city) and (not state or _carries(name, state))))
        line = zip_tail(name) if alone else " · ".join(x for x in (name, full or town) if x)
    else:
        line = zip_tail(f"At home in {_join_town(city, state, '')}") if is_home and city and not address else (full or town)
    # The place type (venueFor.js placeType / isPublic): her own third answer, or a name that says a park or a beach
    # while she has not answered. Her answer of a venue or a home outranks the name.
    place_kind = None if (is_home or _HOME_NAME.match(" ".join(name.split())) or not name or re.match(r"^(tbd|tba)$", name, re.I)) \
        else next((k for k, rx in _KIND_WORDS if rx.search(name)), None)
    # A venue she has BOOKED answers it too (workstreams.js bookedVendorIn, category family "venue": the word, here).
    booked_venue = any(isinstance(x, dict) and not x.get("isInformal") and x.get("status") in _BOOKED
                       and "venue" in _clean(x.get("category")).lower() for x in (ev.get("vendors") or []))
    is_trip = bool(re.search(r"trip", str(ev.get("type") or ""), re.I)) or bool(_clean(ev.get("venueCountry")))
    is_public = not is_home and not is_trip and ((ev.get("venuePublic") is True and bool(ev.get("venueConfirmed"))) or (
        kind_state != "answered" and place_kind in PUBLIC_PLACE_KINDS and bool(re.search(r"\b(?:park|beach)\s*$", name, re.I))
        and not booked_venue))
    return {"name": name, "isHome": is_home, "isPublic": is_public, "kindState": kind_state, "address": address, "fullAddress": full, "townLine": town,
            "displayLine": line, "nameIsStreet": name_is_street}


# The fields that can carry a street. A private home shown "town only" leaves
# them all out, and a street typed as the venue's NAME with them.
STREET_FIELDS = ("venueAddress", "venueStreet", "address")


def is_home(ev: dict) -> bool:
    return venue_for(ev)["isHome"]


def without_home_street(ev: dict) -> dict:
    """The event as a relative may see its place: a private home keeps its
    name (unless the name is the street) and its town, never the street."""
    ev = ev or {}
    vf = venue_for(ev)
    # A street is shown only once the host has said the place is not a private home: while the kind is
    # unanswered it stays out of a relative's view, on purpose (owner decision 12/20/2026), same as at home.
    if not (vf["isHome"] or vf["kindState"] == "unanswered"):
        return ev
    out = {k: v for k, v in ev.items() if k not in STREET_FIELDS}
    if vf["nameIsStreet"]:
        out.pop("venue", None)
    return out


def place_line(ev: dict, private_home=None) -> str:
    """formatVenueAddress(event): name · street, City, ST ZIP. With
    private_home="town", a private home reads only as far as its town."""
    return venue_for(without_home_street(ev) if private_home == "town" else ev)["displayLine"]


_LONE_ZIP = re.compile(r"^\d{5}(?:-\d{4})?$")
_TOWN_BEFORE_ZIP = re.compile(r",\s*([^,·]+,\s*[A-Z]{2}|[^,·]+?\s+[A-Z]{2})$")


def place_parts(ev: dict, private_home=None) -> tuple:
    """(head, tail): place_line cut where its town begins, so the invite says the
    address on TWO lines, the street line then "City, ST ZIP", as the guest's page
    does. THE PORT of src/lib/venueFor.js venueLineParts (pinned to the same
    fixture rows by tests/test_outward_lines.py); change one and you change the
    other. Edges (owner, 12/8/2026): a dangling separator or lead-in ("—", "-", "·",
    a trailing "in"/"at" straight against the town) never ends the street line; a
    lone ZIP never stands as its own line (the "City, ST" before it moves down with
    it); where the cut cannot be known the line stays whole. No town at the end of
    the line: all head, tail ''."""
    vf = venue_for(without_home_street(ev) if private_home == "town" else ev)
    line, town = vf["displayLine"], vf["townLine"]
    if not (town and len(line) > len(town) and line.endswith(town)):
        return line, ""
    rest = line[: len(line) - len(town)]
    m = re.search(r"[\s,·]+$", rest)
    if not (m and m.start() > 0):
        return line, ""
    head, tail = rest[: m.start()], town
    if not re.search(r"[,·]", m.group(0)):
        head = re.sub(r"\s+(?:in|at)$", "", head, flags=re.I)
    head = re.sub(r"\s*[\u2014\u2013\-·,]+$", "", head)
    if _LONE_ZIP.match(tail):
        t = _TOWN_BEFORE_ZIP.search(head)
        if not t:
            return line, ""
        head, tail = head[: t.start()], f"{t.group(1)} {tail}"
    if not head or not line.endswith(tail):
        return line, ""
    return head, tail


def town_line(ev: dict) -> str:
    return venue_for(ev)["townLine"]


# ── which diets (dietRows) ───────────────────────────────────────────────────
# TWIN OF src/lib/dietRows.js (DIET_TAGS, ALLERGY_TAGS, ANSWER_TAGS, PHRASE_TAGS,
# personNeeds' tags, guestDietCounts, dietCountsFor) and src/lib/splitList.js.
# The CONTRACT is the shared fixture
# src/lib/__tests__/fixtures/outwardLines.fixture.json, pinned by
# tests/test_outward_lines.py; the word lists are read against the app's source by
# tests/test_allergy_words_are_the_apps.py. Change one reader and you change the other.
DIET_TAGS = (
    "Vegetarian", "Vegan", "Pescatarian", "Gluten-free", "Dairy-free", "Nut allergy",
    "Shellfish", "Halal", "Kosher", "Alcohol-free", "Egg allergy", "Soy allergy",
    "Fish allergy", "Sesame allergy", "Milk allergy",
    "Diabetic-friendly",
)
ALLERGY_TAGS = ("Nut allergy", "Shellfish", "Egg allergy", "Soy allergy", "Fish allergy",
                "Sesame allergy", "Milk allergy", "Gluten-free")
# THE CELIAC WORD, once: every server reader that asks "does this say celiac?" reads these.
# TWIN OF src/lib/dietOptions.js CELIAC_WORDS.
CELIAC_WORDS = ("celiac", "coeliac")
_CELIAC_PATTERN = "|".join(CELIAC_WORDS)
_CELIAC_ALONE = re.compile(rf"\s*({_CELIAC_PATTERN})\s*", re.I)
_CELIAC_WITHIN = re.compile(rf"\b({_CELIAC_PATTERN})\b", re.I)


def is_celiac_word(text):
    """The whole text is the word (a count the host named "Celiac")."""
    return bool(_CELIAC_ALONE.fullmatch(str(text)))


ANSWER_TAGS = {
    "peanut": "Nut allergy", "peanuts": "Nut allergy", "tree nuts": "Nut allergy", "tree nut": "Nut allergy",
    "milk": "Milk allergy", "milk allergy": "Milk allergy", "wheat / gluten": "Gluten-free", "wheat": "Gluten-free",
    "gluten": "Gluten-free", "no alcohol": "Alcohol-free",
    **dict.fromkeys(CELIAC_WORDS, "Gluten-free"), f"{CELIAC_WORDS[0]} disease": "Gluten-free",
}
# A phrase names an allergen inside other words; word boundaries, so "nutmeg"
# and "fishing trip" name nothing. Same patterns, same order as the app (re.A:
# JavaScript's \b is ASCII).
PHRASE_TAGS = tuple((tag, re.compile(rx, re.I | re.A)) for tag, rx in (
    ("Nut allergy", r"\b(peanuts?|tree ?nuts?|nuts?|almonds?|cashews?|walnuts?|pecans?|pistachios?|hazelnuts?)\b"),
    ("Shellfish", r"\b(shell[- ]?fish|shrimps?|crabs?|lobsters?|clams?|oysters?|mussels?|scallops?|prawns?)\b"),
    ("Fish allergy", r"(?<!shell[- ])\bfish\b"),
    ("Gluten-free", rf"\b(gluten|{_CELIAC_PATTERN}|wheat)\b"),
    ("Milk allergy", r"\b(milk|milk allergy|dairy allergy|allergic to (milk|dairy))\b"),
    ("Dairy-free", r"\b(dairy|lactose)\b"),
    ("Egg allergy", r"\beggs?\b"),
    ("Soy allergy", r"\b(soya?|tofu|edamame)\b"),
    ("Sesame allergy", r"\b(sesame|tahini)\b"),
    ("Vegan", r"\bvegan\b"),
    ("Vegetarian", r"\b(vegetarian|veggie)\b"),
    ("Pescatarian", r"\b(pescatarian|pescetarian)\b"),
    ("Alcohol-free", r"\b(no alcohol|alcohol[- ]free|teetotal)\b"),
    ("Halal", r"\bhalal\b"),
    ("Kosher", r"\bkosher\b"),
))


def _phrase_tags(s):
    return [tag for tag, rx in PHRASE_TAGS if rx.search(str(s or ""))]


def diet_tag_for(s):
    """A short answer ("Peanut", "Veg", "gluten free") -> one DIET_TAG, or None."""
    t = _clean(s).lower()
    if not t:
        return None
    if t in ANSWER_TAGS:
        return ANSWER_TAGS[t]
    short = re.sub(r" (allergy|free)$", "", t)
    for tag in DIET_TAGS:
        tl = tag.lower()
        if tl == t or (len(t) >= 3 and tl.startswith(t)) or (len(t) > 2 and tl.startswith(short)):
            return tag
    return None


def _num(v):
    try:
        n = float(v)
    except (TypeError, ValueError):
        return 0
    if n != n or n in (float("inf"), float("-inf")):
        return 0
    return int(n) if n.is_integer() else n


def _norm_reply(v) -> str:
    return re.sub(r"\s+", " ", unicodedata.normalize("NFKC", "" if v is None else str(v))).strip()


def _split_list(text, sep=r",") -> list:
    """splitList: cut at `sep` wherever it falls outside brackets."""
    s = str(text or "")
    opened, masked = [], list(s)
    for i, ch in enumerate(s):
        if ch in "([{\uff08":
            opened.append(i)
        elif ch in ")]}\uff09" and opened:
            a = opened.pop()
            masked[a:i + 1] = "_" * (i + 1 - a)
    parts, start = [], 0
    for m in re.finditer(sep, "".join(masked)):
        parts.append(s[start:m.start()])
        start = m.end()
    parts.append(s[start:])
    return [x.strip() for x in parts if x.strip()]


def _tags_of_part(p) -> list:
    return [t for t in (diet_tag_for(p), *_phrase_tags(p)) if t]


def _tags_of_list(p) -> list:
    """A part that lists several things ("eggs and milk") names each."""
    subs = [x.strip() for x in re.split(r"[,;/\n]|\band\b|&|\+", p, flags=re.I) if x.strip()]
    return [*_tags_of_part(p), *(t for x in (subs if len(subs) > 1 else []) for t in _tags_of_part(x))]


def _meal_tag_for(meal):
    """A meal is a dish, never an allergy by prefix: the meal "Fish" is not "Fish allergy"."""
    m = _clean(meal)
    if not m or m == "\u2014":
        return None
    tag = diet_tag_for(m)
    return None if tag in ALLERGY_TAGS and tag.lower() != m.lower() else tag


# Bare dairy / lactose / milk beside an allergy word, a severity word or another
# allergen is the Milk ALLERGY; "dairy-free" and "dairy" alone stay a diet.
_DAIRY_BARE = re.compile(r"\b(dairy|lactose|milk)\b(?![- ]?free)", re.I | re.A)
_ALLERGY_WORDS = re.compile("all?[e\u00e9]rg|\u904e\u654f|\u8fc7\u654f|\uc54c\ub808\ub974\uae30|\uc54c\ub7ec\uc9c0|"
                            "\u30a2\u30ec\u30eb\u30ae\u30fc|epipen|anaphyl|intoleran|\\bcan['\u2019]?t eat\\b|\\bcannot eat\\b", re.I)
_SEVERITY = re.compile(r"\b(severe|deadly|serious|life[- ]?threatening|epipen|anaphyla\w*|allerg\w*)\b", re.I | re.A)


def _dairy_ctx(text) -> bool:
    t = _norm_reply(text)
    if not _DAIRY_BARE.search(t):
        return False
    if _ALLERGY_WORDS.search(t) or _SEVERITY.search(t):
        return True
    return any(tag != "Milk allergy" and tag in ALLERGY_TAGS
               for p in re.split(r"[,;/\n]", t) for tag in _tags_of_list(p))


def _person_tags(note, structured, meal, allergens=()) -> set:
    """personNeeds' `tags` for one person."""
    note = _norm_reply(note)
    structured = [_norm_reply(x) for x in structured]
    allergens = [_norm_reply(x) for x in allergens]
    tags = set()
    for p in (x.strip() for x in (*_split_list(note), *structured, *allergens)):
        if not p:
            continue
        found = _tags_of_list(p)
        if p in allergens:     # given AS an allergen: "Dairy" is the allergy, never the diet
            found = ["Milk allergy" if t == "Dairy-free" else t for t in found]
        tags.update(found)
    if _dairy_ctx(", ".join((note, *structured, *allergens))):
        tags.add("Milk allergy")
    meal_tag = _meal_tag_for(_norm_reply(meal))
    if meal_tag:
        tags.add(meal_tag)
    return tags


# ── WHAT A VENDOR IS TOLD BEYOND THE FIXED LIST (audit 12/19, G9 follow-up) ──
# TWIN OF dietRows.js briefAllergyExtras and the personNeeds `otherAllergies`
# readers it uses (same fixture: briefAllergies.fixture.json).
BRIEF_OTHER, BRIEF_HOST = "Other allergy: ", "Host allergy: "
BRIEF_ASK, BRIEF_NOTE = BRIEF_OTHER + "?allergy", BRIEF_OTHER + "?note"
_CELIAC_KEY = "celiac, gluten or wheat allergy"
_ALLERGY_OPTIONS = ("Nut allergy", "Shellfish", "Egg allergy", "Milk allergy", "Soy allergy", "Fish allergy",
                    "Sesame allergy", "Celiac")
_DENIAL = re.compile(r"(i have |we have |has |have )?(no|none|nil|zero|without|not|non)[\s-]*((any|known|food|other|to report)"
                     r"[\s-]+)*(allerg(y|ies|ic|ens?))(\s+to\s+(anything|any\s+foods?|report))?", re.I)
_NO_NEED = re.compile(r"none|n/a|na|nope|no|nil|nothing|no thanks|no restrictions|no dietary (restrictions|needs)|"
                      r"nothing special|all good|fine|ok|okay", re.I)
_ACCESS = re.compile(r"\b(wheelchairs?|wheel chairs?|accessible|accessibility|ada|step[- ]?free|mobility|walkers?|canes?|"
                     r"stairs|elderly|handicap(ped)?|disabled|disability)\b", re.I | re.A)
_FILLER = frozenset("and or plus the a an of with no not only also my is are has have i we she he they please thanks thank "
                    "you guest free to for all any access food foods severe serious mild allergy allergies allergic "
                    "allergen allergens".split())


def _bare(t: str) -> str:
    """The text without the punctuation and space around it."""
    a, b = 0, len(t)
    while a < b and (t[a].isspace() or unicodedata.category(t[a])[0] == "P"):
        a += 1
    while b > a and (t[b - 1].isspace() or unicodedata.category(t[b - 1])[0] == "P"):
        b -= 1
    return t[a:b]


def _is_denial(t) -> bool:
    return bool(_DENIAL.fullmatch(_bare(str(t or "").strip())))


def _norm_full(t) -> str:
    return _norm_reply(t).lower()


def _says_allergy(t) -> bool:
    return bool(_ALLERGY_WORDS.search(t) or _SEVERITY.search(t))


def _names_allergy(t) -> bool:
    return any(x in ALLERGY_TAGS for x in _tags_of_part(t))


def _vocabulary(allergy: bool) -> list:
    words = sorted((w for w in (*DIET_TAGS, *ANSWER_TAGS)
                    if (ANSWER_TAGS.get(w.lower(), w) in ALLERGY_TAGS) is allergy), key=len, reverse=True)
    return [*((rx, tag) for tag, rx in PHRASE_TAGS if (tag in ALLERGY_TAGS) is allergy),
            *((re.compile(r"(?<![^\W_])" + re.escape(w.lower()) + r"(?![^\W_])", re.I), ANSWER_TAGS.get(w.lower(), w))
              for w in words)]


def _understood_part(part, ctx: bool) -> bool:
    s = _norm_full(part)
    if not s or _is_denial(s) or _NO_NEED.fullmatch(_bare(s)):
        return True
    named = set(_tags_of_list(s))
    has_word = bool(_ALLERGY_WORDS.search(s))
    matched = broken = took_allergy = False

    def take(rx, tag):
        nonlocal s, matched, broken
        s, n = rx.subn(" ", s)
        if n:
            matched = True
            broken = broken or bool(tag and tag not in named)
        return bool(n)

    if ctx and _DAIRY_BARE.search(s):
        named.add("Milk allergy")
        took_allergy = take(_DAIRY_BARE, "Milk allergy")
    for rx, tag in _vocabulary(True):
        took_allergy = take(rx, tag) or took_allergy
    if (has_word or _SEVERITY.search(_norm_reply(part))) and not took_allergy:
        return False
    if not has_word:
        for rx, tag in _vocabulary(False):
            take(rx, tag)
    take(_ACCESS, None)
    if broken:
        return False
    tokens = re.sub(r'[&+/\-,;:.!?()"\u201c\u201d]', " ", s).split()
    rest = [t for t in tokens if t not in _FILLER]
    stems = [re.split(r"[\s-]", t.lower())[0] for t in DIET_TAGS] + ["veggie"]
    if (len(rest) == 1 and not matched and not has_word and len(rest[0]) >= 3 and len(tokens) == 1 and named
            and any(v.startswith(rest[0]) for v in stems)):
        return True
    return not rest and matched


def _reply_allergy_key(text):
    """The whole normalized reply when any part of it is not understood, else None."""
    t = _norm_reply(text)
    if not t or _is_denial(t) or _NO_NEED.fullmatch(_bare(t)):
        return None
    ctx = _dairy_ctx(t)
    return None if all(_understood_part(p, ctx) for p in _split_list(t, r"[,;/\n]")) else _norm_full(text)


def _other_allergies(note, structured, allergens) -> set:
    """personNeeds' `otherAllergies` for one person, as normalized words."""
    note = _norm_reply(note)
    structured = [_norm_reply(x) for x in structured]
    allergens = [_norm_reply(x) for x in allergens]
    parts = _split_list(note)
    out = set()
    for p in (x.strip() for x in (*parts, *structured, *allergens)):
        if not p:
            continue
        if p in allergens:
            tags = ["Milk allergy" if t == "Dairy-free" else t for t in _tags_of_list(p)]
            if not (any(t in ALLERGY_TAGS for t in tags) and diet_tag_for(p)):
                out.add(_norm_full(p))
        elif p not in parts:
            out.add(_reply_allergy_key(p))
    out.add(_reply_allergy_key(note))
    every = [note, *structured, *allergens]
    joined = _norm_reply(", ".join(every))
    gluten = bool(re.search(r"\b(gluten|wheat)\b(?![- ]?free)", joined, re.I) and _says_allergy(joined)) or any(
        re.search(r"\b(gluten|wheat)\b", p, re.I) and _says_allergy(p) for p in re.split(r"[,;\n]", joined))
    if (_CELIAC_WITHIN.search(" ".join(every)) or gluten
            or any("Gluten-free" in _tags_of_list(p) for p in allergens)):
        out.add(_CELIAC_KEY)
    out.discard(None)
    return out


def _answer_list(v) -> list:
    if isinstance(v, list):
        return [str(x) for x in v if x]
    s = str(v if v is not None else "").strip()
    return [s] if s else []


def allergy_choices_of(ev: dict) -> list:
    """dietRows.js allergyChoicesOf: the host's ticked allergies."""
    fc = ev.get("foodChoices") if isinstance(ev.get("foodChoices"), dict) else {}
    return [*_answer_list(fc.get("allergies")),
            *(o for o in _answer_list(fc.get("dietary"))
              if o in _ALLERGY_OPTIONS or (o in ALLERGY_TAGS and o != "Gluten-free"))]


def host_food_notes(ev: dict) -> list:
    """dietRows.js hostFoodNotes: typed counts the app cannot read that say no allergy."""
    host = ev.get("dietCounts") if isinstance(ev.get("dietCounts"), dict) else {}
    out = []
    for k, v in host.items():
        w = _norm_full(k)
        if (k in DIET_TAGS or not _num(v) > 0 or (_ALLERGY_WORDS.search(w) and not _is_denial(w))
                or _names_allergy(w) or is_celiac_word(w)):
            continue
        if _dairy_ctx(k) or _reply_allergy_key(k) is not None:
            out.append((k, v))
    return out


def brief_allergy_extras(ev: dict) -> dict:
    ev = ev or {}
    out: dict = {}
    guests = [g for g in (ev.get("guests") or []) if isinstance(g, dict)]
    lists = lambda g, k: g.get(k) if isinstance(g.get(k), list) else []  # noqa: E731
    declared = {_norm_full(a) for g in guests for a in lists(g, "allergens")} - {""}
    for g in guests:
        if re.match(r"^n", str(g.get("rsvp") or ""), re.I):
            continue
        people = [_other_allergies(g.get("needs"), lists(g, "diets"), lists(g, "allergens"))]
        po, po_meal = _clean(g.get("plusOneNeeds")), _clean(g.get("plusOneMeal"))
        if po or (po_meal and po_meal != "\u2014"):
            people.append(_other_allergies(po, [], []))
        for words in people:
            for name in sorted(words):
                if name == _CELIAC_KEY:
                    key = BRIEF_OTHER + name
                else:
                    parts = _split_list(name, r"[,;/\n]")
                    if _is_denial(name) or (name not in declared and all(x in declared for x in parts)):
                        continue
                    key = BRIEF_ASK if name in declared or _says_allergy(name) else BRIEF_NOTE
                out[key] = out.get(key, 0) + 1
    host = ev.get("dietCounts") if isinstance(ev.get("dietCounts"), dict) else {}
    for k, v in host.items():
        w = _norm_full(k)
        if k in DIET_TAGS or not _num(v) > 0:
            continue
        if (_ALLERGY_WORDS.search(w) and not _is_denial(w)) or _names_allergy(w):
            out[BRIEF_ASK] = out.get(BRIEF_ASK, 0) + int(_num(v))
    for _, v in host_food_notes(ev):
        out[BRIEF_NOTE] = out.get(BRIEF_NOTE, 0) + int(_num(v))
    if not ev.get("allergiesAskAgain"):
        counts = diet_counts_for(ev)
        for c in allergy_choices_of(ev):
            if _num(counts.get(c)) > 0:
                continue
            if c in _ALLERGY_OPTIONS or c in DIET_TAGS:
                out[BRIEF_HOST + c] = 1
            else:
                out[BRIEF_ASK] = out.get(BRIEF_ASK, 0) + 1
    return out


def guest_diet_counts(ev: dict) -> dict:
    """Per person, not per row: a guest and their plus-one are two heads."""
    out = {}
    for g in (ev or {}).get("guests") or []:
        if not isinstance(g, dict) or re.match(r"^n", str(g.get("rsvp") or ""), re.I):
            continue
        diets, allergens = (g.get(k) if isinstance(g.get(k), list) else [] for k in ("diets", "allergens"))
        people = [_person_tags(g.get("needs"), diets, g.get("meal"), allergens)]
        po, po_meal = _clean(g.get("plusOneNeeds")), _clean(g.get("plusOneMeal"))
        if po or (po_meal and po_meal != "\u2014"):
            people.append(_person_tags(po, [], po_meal))
        for tags in people:
            for tag in tags:
                out[tag] = out.get(tag, 0) + 1
    return out


def diet_counts_for(ev: dict) -> dict:
    """The host's own tally wins for any tag she gave a number to (zero
    included), EXCEPT an allergy: a host's lower number cannot erase one a
    guest reported, so an allergy counts the higher of the two."""
    host = (ev or {}).get("dietCounts")
    merged = dict(guest_diet_counts(ev))
    for k, v in (host.items() if isinstance(host, dict) else ()):
        merged[k] = max(_num(v), merged.get(k, 0)) if k in ALLERGY_TAGS else _num(v)
    return merged


# ── nothing goes out with a placeholder (src/lib/outwardReady.js) ────────────
# Six root causes, cause 6 (11/23/2026): the server copy of the app's one
# outward guard, for the emails composed here. Same rules: a name creation
# filled in ("My …", empty, the bare type) and an at-home event with no street
# are refused, with the same plain asks.
_ASKS = {
    "name": "Give your event a name first. It is the title everyone sees.",
    "address": "Add the street address first. Guests need it to find you.",
}


def is_placeholder_name(ev: dict) -> bool:
    ev = ev or {}
    name = _clean(ev.get("name"))
    if not name or re.match(r"(?i)^my\s", name):
        return True
    t = _clean(ev.get("type"))
    short = re.sub(r"(?i)^the\s+", "", t)
    bare = {t.lower(), short.lower(), re.sub(r"(?i)\s+party$", "", short).lower()} - {""}
    return name.lower() in bare


def outward_gaps(ev: dict, surface: str = "invite") -> list:
    gaps = []
    if is_placeholder_name(ev):
        gaps.append({"key": "name", "ask": _ASKS["name"]})
    v = venue_for(ev or {})
    findable = bool(v.get("address")) if v.get("isHome") else bool(v.get("name") or v.get("address"))
    if not findable:
        gaps.append({"key": "address", "ask": _ASKS["address"]})
    return gaps


def outward_refusal(ev: dict, surface: str):
    """The plain sentence a refused send answers with, or None when it may go."""
    gaps = outward_gaps(ev, surface)
    return " ".join(g["ask"] for g in gaps) + " Nothing was sent." if gaps else None
