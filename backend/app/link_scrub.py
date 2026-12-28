"""A capability link is a credential: nothing sent to Sentry may carry one.

The server's copy of the list and scrub in src/lib/sentry.js (the two cannot
import each other; tests/test_sentry_scrubs_links.py holds the lists equal).
Add a new secret parameter or route shape to both.
"""
import re

LINK_SECRETS = [
    "g", "rsvp", "vendor", "helper", "family", "portal", "intake", "session_id",
    "docusign_access_token", "docusign_refresh_token",
    "access_token", "refresh_token", "token_hash", "code",
    "token", "provider_token", "provider_refresh_token",
    # Third-party API keys that travel in a query string.
    "appid", "api_key", "key",
]
# Public routes whose secret is the third part, not the second.
TWO_PART_ROUTES = ["questions/unsubscribe", "email/stop"]


def _encoded(hex_codes: str) -> str:
    """A link inside another link arrives percent-encoded, once or more."""
    return f"%(?:25)*(?:{hex_codes})"


_SLASH = f"(?:/|{_encoded('2F')})"
_PLAIN_LEAD = "^|[?#]|&(?:amp;)?"
_ANY_LEAD = f"^|[?#]|(?:&|{_encoded('26')})(?:amp(?:;|{_encoded('3B')}))?|{_encoded('23|3F')}"
_NAMES = "|".join(LINK_SECRETS)
_VALUE = r"""[^&#\s"'<>]"""
# Written plainly, the whole value goes. Inside an encoded link it ends at the
# next encoded & or #, so what follows is read in turn.
_PLAIN_VALUE = re.compile(f"((?:{_PLAIN_LEAD})(?:{_NAMES})=){_VALUE}+", re.I)
_WRAPPED_VALUE = re.compile(
    f"((?:{_ANY_LEAD})(?:{_NAMES})(?:=|{_encoded('3D')}))(?:(?!{_encoded('23|26')}){_VALUE})+", re.I)
_PART = f"(?:(?!{_encoded('23|26|2F|3F')})" + r"""[^/?#&\s"'<>])+"""
_ROUTE = "|".join([r.replace("/", _SLASH) for r in TWO_PART_ROUTES] + [_PART])
_PUBLIC_CODE = re.compile(f"({_SLASH}api{_SLASH}public{_SLASH}(?:{_ROUTE}){_SLASH}){_PART}", re.I)


def _scrub_text(text: str) -> str:
    for pattern in (_PLAIN_VALUE, _WRAPPED_VALUE, _PUBLIC_CODE):
        text = pattern.sub(r"\1[removed]", text)
    return text


def scrub_links(value):
    """Every string at any depth, cleaned. Returns a copy."""
    if isinstance(value, str):
        return _scrub_text(value)
    if isinstance(value, dict):
        return {k: scrub_links(v) for k, v in value.items()}
    if isinstance(value, (list, tuple)):
        return [scrub_links(v) for v in value]
    return value
