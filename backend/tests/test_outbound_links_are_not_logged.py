"""httpx logs every request line, URL included, at INFO, and the server logs at
INFO. The venue read promises the link and its host are never logged."""
import asyncio
import ipaddress
import logging

import httpx

import app.main  # noqa: F401  (sets up the server's logging)
from app.venue_read import fetch_public_page


def test_a_venue_link_is_never_logged(caplog):
    caplog.set_level(logging.INFO)

    async def resolver(host):
        return [ipaddress.ip_address("93.184.216.34")]

    page = httpx.MockTransport(
        lambda request: httpx.Response(200, headers={"content-type": "text/html"}, content=b"<html></html>"))
    asyncio.run(fetch_public_page("https://venue.example.com/rooms?guest=abc123",
                                  resolver=resolver, transport=page))
    assert "93.184.216.34" not in caplog.text
    assert "venue.example.com" not in caplog.text
    assert "abc123" not in caplog.text
