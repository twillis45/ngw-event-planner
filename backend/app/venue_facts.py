"""venue_facts — the public facts a venue's own page states, and nothing else.

Pure: HTML text and the page's final URL in, a small dict out. No network, no storage. Priority, most
structured first: schema.org JSON-LD, then Open Graph, then the page title, then tel:/mailto: links and a
visible <address> block. A visible address is kept as the page wrote it (`addressText`); it is never split by
guess. The page's prose, images and markup are never returned: only a name, an address, a phone, an email,
the structured-data type and the host the facts came from.
"""
import html as _html
import json
import re
from html.parser import HTMLParser
from typing import Dict, List, Optional
from urllib.parse import unquote, urlparse

VENUE_TYPES = ("Hotel", "Resort", "LodgingBusiness", "EventVenue", "BedAndBreakfast", "Motel", "Hostel",
               "Restaurant", "BarOrPub", "Winery", "Campground", "LocalBusiness", "Place", "CivicStructure")
_EMAIL = re.compile(r"^[^@\s]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$", re.I)
_MARKS = re.compile(r"[®™©]")
_TAGLINE = re.compile(r"\s+[|–—]\s+|\s+-\s+")
CAP = 120
# A title that is an error page's, not a venue's: never read as a name.
_NOT_A_NAME = re.compile(r"not found|\b404\b|\berror\b|access denied|forbidden|just a moment|attention required|unavailable|robot|captcha", re.I)


def _clean(v, cap=CAP) -> str:
    if not isinstance(v, str):
        return ""
    v = _MARKS.sub("", _html.unescape(v))
    return re.sub(r"\s+", " ", v).strip()[:cap]


class _Page(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.ld: List[str] = []
        self.meta: Dict[str, str] = {}
        self.tels: List[str] = []
        self.mails: List[str] = []
        self.title = ""
        self.h1 = ""
        self.address_text = ""
        self._in = None  # which element's text is being collected
        self._buf: List[str] = []

    def handle_starttag(self, tag, attrs):
        a = {k.lower(): (v or "") for k, v in attrs}
        if tag == "meta":
            key = (a.get("property") or a.get("name") or "").lower()
            if key and "content" in a and key not in self.meta:
                self.meta[key] = a["content"]
        elif tag == "a":
            href = a.get("href", "").strip()
            if href.lower().startswith("tel:"):
                self.tels.append(unquote(href[4:]))
            elif href.lower().startswith("mailto:"):
                self.mails.append(unquote(href[7:].split("?")[0]))
        elif tag == "script" and "ld+json" in a.get("type", "").lower():
            self._in, self._buf = "ld", []
        elif tag in ("title", "h1", "address") and self._in is None:
            self._in, self._buf = tag, []

    def handle_data(self, data):
        if self._in:
            self._buf.append(data)

    def handle_endtag(self, tag):
        if self._in == "ld" and tag == "script":
            self.ld.append("".join(self._buf))
        elif self._in == tag and tag in ("title", "h1", "address"):
            text = _clean(" ".join(self._buf), 200)
            if tag == "title" and not self.title:
                self.title = text
            elif tag == "h1" and not self.h1:
                self.h1 = text
            elif tag == "address" and not self.address_text:
                self.address_text = text
        else:
            return
        self._in, self._buf = None, []


def _types(node) -> List[str]:
    t = node.get("@type") if isinstance(node, dict) else None
    return [t] if isinstance(t, str) else [x for x in (t or []) if isinstance(x, str)]


def _nodes(obj):
    if isinstance(obj, list):
        for x in obj:
            yield from _nodes(x)
    elif isinstance(obj, dict):
        yield obj
        for k in ("@graph", "mainEntity", "mainEntityOfPage"):
            if k in obj:
                yield from _nodes(obj[k])


def _venue_node(blocks: List[str]) -> Optional[dict]:
    best, rank = None, 99
    for raw in blocks:
        try:
            data = json.loads(raw)
        except ValueError:
            continue
        for node in _nodes(data):
            for t in _types(node):
                if t in VENUE_TYPES and VENUE_TYPES.index(t) < rank:
                    best, rank = node, VENUE_TYPES.index(t)
    return best


def _first_segment(s: str) -> str:
    return _TAGLINE.split(s)[0].strip()


def _name(page: _Page, node) -> str:
    if node and _clean(node.get("name")):
        return _clean(node.get("name"))
    site = _clean(page.meta.get("og:site_name"))
    seg = _first_segment(_clean(page.meta.get("og:title"))) or _first_segment(_clean(page.title))
    # A site name published in capitals ("NIZUC Resort & Spa") reads as the title's own casing when they match.
    if site and seg and site.lower() == seg.lower():
        return seg
    out = site or seg or _clean(page.h1)
    return "" if _NOT_A_NAME.search(out) else out


def extract_venue_facts(html_text: str, final_url: str) -> dict:
    page = _Page()
    try:
        page.feed(html_text or "")
        page.close()
    except Exception:  # a page the parser cannot finish still yields what it had
        pass
    node = _venue_node(page.ld)
    addr = (node or {}).get("address")
    if isinstance(addr, str):
        addr_text, addr = _clean(addr, 200), {}
    else:
        addr_text, addr = "", (addr if isinstance(addr, dict) else {})
    country = addr.get("addressCountry")
    if isinstance(country, dict):
        country = country.get("name") or country.get("@id")
    m = page.meta
    street = _clean(addr.get("streetAddress")) or _clean(m.get("og:street-address") or m.get("business:contact_data:street_address"))
    city = _clean(addr.get("addressLocality")) or _clean(m.get("og:locality") or m.get("business:contact_data:locality"))
    region = _clean(addr.get("addressRegion")) or _clean(m.get("og:region") or m.get("business:contact_data:region"))
    postcode = _clean(addr.get("postalCode"), 20) or _clean(m.get("og:postal-code") or m.get("business:contact_data:postal_code"), 20)
    country = _clean(country, 60) or _clean(m.get("og:country-name") or m.get("business:contact_data:country_name"), 60)
    phone = _clean((node or {}).get("telephone"), 40) or _clean(m.get("og:phone_number") or m.get("business:contact_data:phone_number"), 40) \
        or (_clean(page.tels[0], 40) if page.tels else "")
    email = _clean((node or {}).get("email"), 80) or _clean(m.get("og:email"), 80) or (_clean(page.mails[0], 80) if page.mails else "")
    email = email[7:] if email.lower().startswith("mailto:") else email
    if not _EMAIL.match(email):
        email = ""
    structured = bool(street or city or region or country)
    if not structured and not addr_text:
        addr_text = page.address_text
    kind = next((t for t in _types(node or {}) if t in VENUE_TYPES), "") if node else ""
    name = _name(page, node)
    found = [k for k, ok in (("name", bool(name)), ("address", bool(structured or addr_text)), ("phone", bool(phone)), ("email", bool(email))) if ok]
    return {
        "name": name, "kind": kind, "street": street, "city": city, "region": region, "postcode": postcode,
        "country": country, "addressText": addr_text, "phone": phone, "email": email,
        "sourceHost": (urlparse(final_url or "").hostname or "")[:100], "found": found,
    }
