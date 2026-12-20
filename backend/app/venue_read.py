"""venue_read — read ONE public page a host pasted, under every SSRF guard, and hand back its text.

This is the open-host sibling of safe_fetch.safe_get (which needs an allowlist): a venue's own website can be any
public host. The guards, all tested in tests/test_venue_read.py:

  * https only, port 443 only, no credentials in the URL;
  * a host that is an IP in ANY spelling (dotted, decimal, hex, octal, short, bracketed IPv6) is refused before
    any lookup: a site's name is a name;
  * the name is resolved here, EVERY address it answers with must be public (not private, loopback, link-local
    169.254.0.0/16 cloud metadata, multicast, reserved, unspecified; IPv4-mapped IPv6 unwrapped), and the
    connection is then PINNED to the address that was checked (the URL host is the IP; Host and TLS SNI carry the
    name), so a name that answers differently a moment later cannot move the connect (DNS rebinding);
  * redirects are followed by hand, at most 3, and each hop passes every check again;
  * 5 s for the whole read, 512 KB read at most (the first 512 KB is kept; a page's facts sit in its head),
    text/html or xhtml only;
  * Accept-Encoding: identity, and any other Content-Encoding is refused, so 512 KB means 512 KB of bytes (no gzip bomb);
  * only headers chosen here are sent: no cookie, no Authorization, no Referer, nothing from the caller, and a
    generic User-Agent with no contact detail;
  * a failure is one of a few fixed codes. Nothing here logs the URL or the host.
"""
import asyncio
import ipaddress
import re
import socket
from typing import Callable, List, Optional, Tuple
from urllib.parse import urlsplit

import httpx

from .safe_fetch import _ip_is_public

MAX_BYTES = 512 * 1024
MAX_REDIRECTS = 3
TOTAL_TIMEOUT = 5.0
USER_AGENT = "Mozilla/5.0 (compatible; VenuePageReader/1.0)"
HTML_TYPES = ("text/html", "application/xhtml+xml")
_LAST_LABEL_NUMERIC = re.compile(r"(^|\.)(0x[0-9a-f]*|[0-9]+)$", re.I)


class VenueReadError(Exception):
    """code is one of: bad_link, blocked, not_html, declined, slow, unreachable."""

    def __init__(self, code: str):
        super().__init__(code)
        self.code = code


async def _system_resolve(host: str) -> List[ipaddress._BaseAddress]:
    try:
        infos = await asyncio.get_running_loop().getaddrinfo(host, 443, proto=socket.IPPROTO_TCP)
    except Exception:
        raise VenueReadError("unreachable")
    out = []
    for info in infos:
        try:
            out.append(ipaddress.ip_address(info[4][0]))
        except ValueError:
            continue
    if not out:
        raise VenueReadError("unreachable")
    return out


def _check_link(url: str) -> Tuple[str, str]:
    """(host, path_and_query) for a link that may be read, else VenueReadError('bad_link')."""
    try:
        p = urlsplit(url.strip())
        port = p.port
    except Exception:
        raise VenueReadError("bad_link")
    host = (p.hostname or "").lower().rstrip(".")
    try:
        host = host.encode("idna").decode("ascii") if host else host   # a bucher.de with an umlaut is a real site; fullwidth digits fold to ASCII here
    except UnicodeError:
        raise VenueReadError("bad_link")
    if p.scheme != "https" or not host or p.username or p.password or port not in (None, 443):
        raise VenueReadError("bad_link")
    try:
        ipaddress.ip_address(host)
        raise VenueReadError("bad_link")
    except ValueError:
        pass
    if ":" in host or _LAST_LABEL_NUMERIC.search(host) or "." not in host:
        raise VenueReadError("bad_link")
    return host, (p.path or "/") + ("?" + p.query if p.query else "")


async def fetch_public_page(url: str, *, resolver: Optional[Callable] = None, transport=None,
                            total_timeout: float = TOTAL_TIMEOUT) -> Tuple[str, str]:
    """(html_text, final_url). Raises VenueReadError."""
    try:
        return await asyncio.wait_for(_read(url, resolver or _system_resolve, transport), total_timeout)
    except asyncio.TimeoutError:
        raise VenueReadError("slow")


async def _read(url, resolver, transport):
    current = url
    async with httpx.AsyncClient(transport=transport, follow_redirects=False, timeout=httpx.Timeout(5.0)) as client:
        for _ in range(MAX_REDIRECTS + 1):
            host, target = _check_link(current)
            addrs = await resolver(host)
            if not addrs or not all(_ip_is_public(a) for a in addrs):
                raise VenueReadError("blocked")
            ip = addrs[0]
            netloc = f"[{ip}]" if ip.version == 6 else str(ip)
            client.cookies.clear()                      # no cookie survives a hop
            try:
                req = client.build_request(
                    "GET", f"https://{netloc}:443{target}",
                    # identity: the body is read as the network sends it, so the byte cap is a cap on bytes (no gzip bomb)
                    headers={"Host": host, "Accept": ", ".join(HTML_TYPES), "Accept-Encoding": "identity", "User-Agent": USER_AGENT},
                    extensions={"sni_hostname": host},
                )
            except Exception:
                raise VenueReadError("unreachable")
            try:
                resp = await client.send(req, stream=True)
            except httpx.TimeoutException:
                raise VenueReadError("slow")
            except Exception:
                raise VenueReadError("unreachable")
            try:
                if resp.is_redirect:
                    loc = resp.headers.get("location")
                    if not loc:
                        raise VenueReadError("unreachable")
                    current = str(httpx.URL(current).join(loc))
                    continue
                if resp.status_code >= 400:
                    raise VenueReadError("declined")
                if (resp.headers.get("content-encoding") or "identity").strip().lower() not in ("", "identity"):
                    raise VenueReadError("unreachable")
                ctype = (resp.headers.get("content-type") or "").split(";")[0].strip().lower()
                if ctype not in HTML_TYPES:
                    raise VenueReadError("not_html")
                chunks, total = [], 0
                async for chunk in resp.aiter_bytes():
                    room = MAX_BYTES - total
                    chunks.append(chunk[:room])
                    total += len(chunks[-1])
                    if total >= MAX_BYTES:
                        break
                return b"".join(chunks).decode("utf-8", errors="replace"), current
            finally:
                await resp.aclose()
    raise VenueReadError("unreachable")
