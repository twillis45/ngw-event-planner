"""venue_facts — the public facts a venue's own page states, and nothing else.

Pure: HTML text and the page's final URL in, a small dict out. No network, no storage. Priority, most
structured first: schema.org JSON-LD, then Open Graph, then the page title, then tel:/mailto: links and a
visible <address> block. A visible address is kept as the page wrote it (`addressText`); it is never split by
guess. The page's prose, images and markup are never returned: only a name, an address, a phone, an email,
the structured-data type and the host the facts came from.

The input is hostile, so the scan is LINEAR and BOUNDED (security review 12/15/2026): no HTMLParser (it is quadratic on
crafted pages), only the first SCAN_BYTES are read, every tag is cut at TAG_MAX characters, at most MAX_TAGS tags and
MAX_LD JSON-LD blocks are looked at, a block over LD_MAX is skipped, and JSON nesting is capped (RecursionError is
caught). An email or phone that is not a plain address or number is dropped, never passed on.
"""
import html as _html
import json
import re
from typing import List, Optional
from urllib.parse import unquote, urlparse

VENUE_TYPES = ("Hotel", "Resort", "LodgingBusiness", "EventVenue", "BedAndBreakfast", "Motel", "Hostel",
               "Restaurant", "BarOrPub", "Winery", "Campground", "LocalBusiness", "Place", "CivicStructure")
# A plain address: a local part of letters, digits and . _ + - only (no ? & % , ; = < > " or space), a real domain.
_EMAIL = re.compile(r"^[A-Za-z0-9._+-]{1,64}@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$")
# A phone is digits with the usual separators, an optional leading +, and an optional extension: no letters otherwise.
_PHONE = re.compile(r"^[+(]?[0-9][0-9 ()./-]{5,24}[0-9](?:\s?(?:ext\.?|x)\s?[0-9]{1,5})?$", re.I)
_MARKS = re.compile(r"[®™©]")
_TAGLINE = re.compile(r"\s+[|–—]\s+|\s+-\s+")
_ATTR = re.compile(r"""([a-zA-Z_:][-a-zA-Z0-9_:.]{0,40})\s*=\s*(?:"([^"]{0,600})"|'([^']{0,600})'|([^\s"'>]{1,600}))""")
_STRIP = re.compile(r"<[^>]{0,200}>")
CAP = 120
SCAN_BYTES = 200 * 1024
TAG_MAX = 1500
MAX_TAGS = 20000
MAX_LD = 8
LD_MAX = 64 * 1024
MAX_DEPTH = 8
MAX_NODES = 400
# A title that is an error page's, not a venue's: never read as a name.
_NOT_A_NAME = re.compile(r"not found|\b404\b|\berror\b|access denied|forbidden|just a moment|attention required|unavailable|robot|captcha", re.I)


def _clean(v, cap=CAP) -> str:
    if not isinstance(v, str):
        return ""
    v = _MARKS.sub("", _html.unescape(v))
    return re.sub(r"\s+", " ", v).strip()[:cap]


def _attrs(tag: str) -> dict:
    out = {}
    for m in _ATTR.finditer(tag):
        k = m.group(1).lower()
        if k not in out:
            out[k] = m.group(2) if m.group(2) is not None else (m.group(3) if m.group(3) is not None else m.group(4))
    return out


def _text_after(low: str, raw: str, start: int, close: str, limit: int) -> str:
    end = low.find(close, start, start + limit)
    return _clean(_STRIP.sub(" ", raw[start:end]), 200) if end != -1 else ""


class _Scan:
    def __init__(self):
        self.ld: List[str] = []
        self.meta: dict = {}
        self.tels: List[str] = []
        self.mails: List[str] = []
        self.title = self.h1 = self.address_text = ""


def _scan(raw: str) -> _Scan:
    raw = raw[:SCAN_BYTES]
    low = raw.lower()
    sc, i, tags, n = _Scan(), 0, 0, len(raw)
    while tags < MAX_TAGS:
        i = low.find("<", i)
        if i == -1 or i + 1 >= n:
            break
        tags += 1
        if low.startswith("<!--", i):
            j = low.find("-->", i + 4)
            if j == -1:
                break
            i = j + 3
            continue
        nxt = low[i + 1]
        if not (nxt.isalpha()):
            i += 1
            continue
        end = low.find(">", i, i + TAG_MAX)
        if end == -1:
            i += 1
            continue
        tag = raw[i + 1:end]
        name = re.match(r"[a-z0-9]+", low[i + 1:i + 12]).group(0) if re.match(r"[a-z0-9]+", low[i + 1:i + 12]) else ""
        if name in ("script", "style"):
            close = low.find("</" + name, end + 1)
            if close == -1:
                break
            if name == "script" and len(sc.ld) < MAX_LD and "ld+json" in tag.lower() and close - end <= LD_MAX:
                sc.ld.append(raw[end + 1:close])
            i = close + 1
            continue
        if name == "meta":
            a = _attrs(tag)
            key = (a.get("property") or a.get("name") or "").lower()
            if key and "content" in a and key not in sc.meta:
                sc.meta[key] = a["content"]
        elif name == "a" and (len(sc.tels) < 1 or len(sc.mails) < 1):
            href = _attrs(tag).get("href", "").strip()
            hl = href.lower()
            if hl.startswith("tel:") and not sc.tels:
                sc.tels.append(unquote(href[4:]))
            elif hl.startswith("mailto:") and not sc.mails:
                sc.mails.append(unquote(href[7:]))
        elif name == "title" and not sc.title:
            sc.title = _text_after(low, raw, end + 1, "</title", 600)
        elif name == "h1" and not sc.h1:
            sc.h1 = _text_after(low, raw, end + 1, "</h1", 600)
        elif name == "address" and not sc.address_text:
            sc.address_text = _text_after(low, raw, end + 1, "</address", 800)
        i = end + 1
    return sc


def _types(node) -> List[str]:
    t = node.get("@type") if isinstance(node, dict) else None
    return [t] if isinstance(t, str) else [x for x in (t or []) if isinstance(x, str)]


def _nodes(obj):
    """Dicts reachable through lists, @graph and mainEntity, breadth first, to MAX_DEPTH and MAX_NODES."""
    frontier, seen = [obj], 0
    for _ in range(MAX_DEPTH):
        nxt = []
        for x in frontier:
            if isinstance(x, list):
                nxt.extend(x[:MAX_NODES])
            elif isinstance(x, dict):
                seen += 1
                if seen > MAX_NODES:
                    return
                yield x
                for k in ("@graph", "mainEntity", "mainEntityOfPage"):
                    if k in x:
                        nxt.append(x[k])
        frontier = nxt
        if not frontier:
            return


def _venue_node(blocks: List[str]) -> Optional[dict]:
    best, rank = None, 99
    for raw in blocks:
        try:
            data = json.loads(raw)
        except (ValueError, RecursionError, MemoryError):
            continue
        for node in _nodes(data):
            for t in _types(node):
                if t in VENUE_TYPES and VENUE_TYPES.index(t) < rank:
                    best, rank = node, VENUE_TYPES.index(t)
    return best


def _first_segment(s: str) -> str:
    return _TAGLINE.split(s)[0].strip()


def _name(sc: _Scan, node) -> str:
    if node and _clean(node.get("name")):
        return _clean(node.get("name"))
    site = _clean(sc.meta.get("og:site_name"))
    seg = _first_segment(_clean(sc.meta.get("og:title"))) or _first_segment(_clean(sc.title))
    # A site name published in capitals ("NIZUC Resort & Spa") reads as the title's own casing when they match.
    if site and seg and site.lower() == seg.lower():
        return seg
    out = site or seg or _clean(sc.h1)
    return "" if _NOT_A_NAME.search(out) else out


def _email(raw: str) -> str:
    e = _clean(raw, 80)
    if e.lower().startswith("mailto:"):
        e = e[7:]
    return e if _EMAIL.match(e) else ""


def _phone(raw: str) -> str:
    p = _clean(raw, 40)
    return p if _PHONE.match(p) else ""


def extract_venue_facts(html_text: str, final_url: str) -> dict:
    sc = _scan(html_text or "")
    node = _venue_node(sc.ld)
    addr = (node or {}).get("address")
    if isinstance(addr, str):
        addr_text, addr = _clean(addr, 200), {}
    else:
        addr_text, addr = "", (addr if isinstance(addr, dict) else {})
    country = addr.get("addressCountry")
    if isinstance(country, dict):
        country = country.get("name") or country.get("@id")
    m = sc.meta
    street = _clean(addr.get("streetAddress")) or _clean(m.get("og:street-address") or m.get("business:contact_data:street_address"))
    city = _clean(addr.get("addressLocality")) or _clean(m.get("og:locality") or m.get("business:contact_data:locality"))
    region = _clean(addr.get("addressRegion")) or _clean(m.get("og:region") or m.get("business:contact_data:region"))
    postcode = _clean(addr.get("postalCode"), 20) or _clean(m.get("og:postal-code") or m.get("business:contact_data:postal_code"), 20)
    country = _clean(country, 60) or _clean(m.get("og:country-name") or m.get("business:contact_data:country_name"), 60)
    phone = _phone((node or {}).get("telephone")) or _phone(m.get("og:phone_number") or m.get("business:contact_data:phone_number") or "") \
        or (_phone(sc.tels[0]) if sc.tels else "")
    email = _email((node or {}).get("email")) or _email(m.get("og:email") or "") or (_email(sc.mails[0].split("?")[0]) if sc.mails else "")
    structured = bool(street or city or region or country)
    if not structured and not addr_text:
        addr_text = sc.address_text
    kind = next((t for t in _types(node or {}) if t in VENUE_TYPES), "") if node else ""
    name = _name(sc, node)
    found = [k for k, ok in (("name", bool(name)), ("address", bool(structured or addr_text)), ("phone", bool(phone)), ("email", bool(email))) if ok]
    return {
        "name": name, "kind": kind, "street": street, "city": city, "region": region, "postcode": postcode,
        "country": country, "addressText": addr_text, "phone": phone, "email": email,
        "sourceHost": (urlparse(final_url or "").hostname or "")[:100], "found": found,
    }
