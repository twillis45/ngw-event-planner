"""The caller's address as a rate-limit bucket (moved out of routers/rsvp.py so the venue route reuses it, 12/15/2026).

Small on purpose: no imports beyond fastapi, so any route can use it."""
from fastapi import Request


def client_ip(request: Request) -> str:
    # Used only as a rate-limit bucket, never trusted for authz.
    #
    # X-Forwarded-For is a client-controllable, comma-separated chain
    # (client, proxy1, proxy2, ...). The FIRST hop is attacker-supplied and trivially
    # spoofable/rotatable — using it lets one caller dodge the per-IP limit by sending
    # a fresh fake IP each request. On Render the trusted client IP is the LAST hop
    # appended by the platform's own proxy, so we take the rightmost entry.
    xff = request.headers.get("x-forwarded-for")
    if xff:
        hops = [h.strip() for h in xff.split(",") if h.strip()]
        if hops:
            return hops[-1]
    return request.client.host if request.client else "unknown"
