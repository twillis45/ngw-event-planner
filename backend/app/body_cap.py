"""Read a request body without ever holding more than a cap (receipt photos, 12/8/2026).

`await request.body()` reads everything before any size check can run, so a caller
who omits or lies about Content-Length could make the server buffer an arbitrary
amount. This stops reading the moment the cap is passed.
"""
from typing import Optional

from fastapi import Request


async def read_capped(request: Request, limit: int) -> Optional[bytes]:
    """The body, or None when it is larger than `limit` bytes. Checks the declared
    length first (nothing is read), then counts while streaming."""
    declared = request.headers.get("content-length")
    if declared and declared.isdigit() and int(declared) > limit:
        return None
    chunks, total = [], 0
    async for chunk in request.stream():
        total += len(chunk)
        if total > limit:
            return None
        chunks.append(chunk)
    return b"".join(chunks)
