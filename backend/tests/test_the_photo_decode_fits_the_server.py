"""One large upload must not use up the API server's memory (owner, 12/30/2026).

The server has 512 MB. Decoding a 40 MP JPEG added about 420 MB, a 40 MP WEBP
about 610 MB, and nothing limited how many were decoded at once. Every upload
path (guest, host, receipt, invite card) decodes in guest_photos.clean_photo, so
the bound is there and these tests call it.

Memory is the process's own peak (VmHWM), reset just before the decode, in a
fresh process per case so nothing already allocated hides the cost.
"""
import io
import json
import os
import subprocess
import sys
import threading
from pathlib import Path

import pytest
from PIL import ExifTags, Image

if "asyncpg" not in sys.modules:
    import types
    _stub = types.ModuleType("asyncpg")
    _stub.Pool = object
    sys.modules["asyncpg"] = _stub

import app.routers.guest_photos as gp

BACKEND = Path(__file__).resolve().parents[1]
DECODE_BUDGET_MB = 300          # of the server's 512, above what the API already holds

_CHILD = r"""
import json, sys, threading, types
sys.modules["asyncpg"] = types.SimpleNamespace(Pool=object)
import app.routers.guest_photos as gp

def mb(key):
    with open("/proc/self/status") as f:
        for line in f:
            if line.startswith(key):
                return int(line.split()[1]) / 1024

raws = [open(p, "rb").read() for p in sys.argv[1:]]
with open("/proc/self/clear_refs", "w") as f:
    f.write("5")
base = mb("VmRSS")
out = []
def run(raw):
    try:
        _d, w, h = gp.clean_photo(raw)
        out.append([200, w, h])
    except gp.PhotoRefused as e:
        out.append([e.status, 0, 0])
threads = [threading.Thread(target=run, args=(r,)) for r in raws]
for t in threads: t.start()
for t in threads: t.join()
print(json.dumps({"mb": mb("VmHWM") - base, "out": out}))
"""


def _picture(path: Path, size, mode="RGB", **save):
    """Made in a child, so the test process never holds the full picture."""
    code = ("import sys\nfrom PIL import Image\n"
            f"g = Image.linear_gradient('L').resize({tuple(size)!r})\n"
            f"Image.merge({mode!r}, [g] * len({mode!r})).save(sys.argv[1], **{save!r})\n")
    subprocess.run([sys.executable, "-c", code, str(path)], check=True)
    return path


def _decode(*paths):
    if not os.path.exists("/proc/self/clear_refs"):
        pytest.skip("peak memory is read from /proc (Linux, as CI and the server are)")
    r = subprocess.run([sys.executable, "-c", _CHILD, *map(str, paths)], cwd=BACKEND,
                       capture_output=True, text=True, check=True)
    return json.loads(r.stdout)


def _four_by_three(pixels):
    w = int((pixels * 4 / 3) ** 0.5) // 4 * 4
    return w, w * 3 // 4


# The sizes phone cameras save: 12 MP, 24 MP and the largest still accepted.
CAMERA = {"12mp": (4032, 3024), "24mp": (5712, 4284), "max": (7296, 5472)}


@pytest.mark.parametrize("name", list(CAMERA))
@pytest.mark.parametrize("progressive", [False, True])
def test_a_camera_jpeg_is_accepted_within_the_budget(tmp_path, name, progressive):
    got = _decode(_picture(tmp_path / "c.jpg", CAMERA[name], quality=85, progressive=progressive))
    assert got["out"] == [[200, gp.MAX_EDGE, gp.MAX_EDGE * 3 // 4]]
    assert got["mb"] < DECODE_BUDGET_MB, f"{name}: +{got['mb']:.0f} MB"


@pytest.mark.parametrize("ext,mode", [("png", "RGBA"), ("webp", "RGB"), ("webp", "RGBA")])
def test_the_largest_accepted_png_or_webp_is_within_the_budget(tmp_path, ext, mode):
    size = _four_by_three(gp.MAX_PIXELS_WHOLE)
    got = _decode(_picture(tmp_path / f"c.{ext}", size, mode))
    assert got["out"][0][0] == 200
    assert got["mb"] < DECODE_BUDGET_MB, f"{ext} {mode}: +{got['mb']:.0f} MB"


@pytest.mark.parametrize("ext", ["png", "webp"])
def test_a_png_or_webp_past_its_cap_is_refused_before_it_is_decoded(tmp_path, ext):
    got = _decode(_picture(tmp_path / f"c.{ext}", _four_by_three(gp.MAX_PIXELS_WHOLE * 1.2)))
    assert got["out"][0][0] == 413
    assert got["mb"] < DECODE_BUDGET_MB / 4, f"{ext}: +{got['mb']:.0f} MB"


def test_a_12mp_screenshot_or_camera_png_is_still_accepted():
    assert gp.MAX_PIXELS_WHOLE >= 4032 * 3024
    assert gp.MAX_PIXELS_WHOLE >= 5120 * 2880      # a 5K screenshot


def test_the_largest_jpeg_is_decoded_smaller_than_it_is(tmp_path):
    w, h = CAMERA["max"]
    got = _decode(_picture(tmp_path / "c.jpg", (w, h), quality=85))
    whole_mb = w * h * 4 / 2**20                       # the decoded picture alone, at full size
    assert got["mb"] < whole_mb, f"+{got['mb']:.0f} MB against {whole_mb:.0f} MB whole"


def test_uploads_arriving_together_decode_one_at_a_time(tmp_path):
    # The costliest file accepted, so four at once would be far past the budget.
    p = _picture(tmp_path / "c.webp", _four_by_three(gp.MAX_PIXELS_WHOLE), "RGBA")
    got = _decode(*[p] * 4)
    assert [o[0] for o in got["out"]] == [200] * 4
    assert got["mb"] < DECODE_BUDGET_MB, f"four at once: +{got['mb']:.0f} MB"


def _small_jpeg():
    out = io.BytesIO()
    Image.new("RGB", (40, 30), (10, 20, 30)).save(out, "JPEG")
    return out.getvalue()


def test_a_full_queue_answers_try_again_at_once(monkeypatch):
    monkeypatch.setattr(gp, "DECODE_QUEUE_MAX", 0)
    assert gp._decode_slot.acquire(blocking=False)
    try:
        with pytest.raises(gp.PhotoRefused) as e:
            gp.clean_photo(_small_jpeg())
    finally:
        gp._decode_slot.release()
    assert (e.value.status, e.value.message) == (503, gp.BUSY)


def test_a_wait_that_runs_out_answers_try_again_and_frees_its_place(monkeypatch):
    monkeypatch.setattr(gp, "DECODE_WAIT_S", 0.05)
    assert gp._decode_slot.acquire(blocking=False)
    try:
        with pytest.raises(gp.PhotoRefused) as e:
            gp.clean_photo(_small_jpeg())
    finally:
        gp._decode_slot.release()
    assert e.value.status == 503 and gp._decode_waiting == 0
    assert gp.clean_photo(_small_jpeg())[1:] == (40, 30)


def test_a_refused_file_frees_the_slot():
    with pytest.raises(gp.PhotoRefused):
        gp.clean_photo(b"\xff\xd8\xff" + b"not a jpeg")
    assert gp.clean_photo(_small_jpeg())[1:] == (40, 30)


def test_a_large_sideways_jpeg_still_lands_upright_and_bare():
    """The reduced-size decode keeps the orientation and drops every tag."""
    w, h = CAMERA["24mp"]
    img = Image.new("RGB", (w, h), (0, 0, 255))
    img.paste((255, 0, 0), (0, 0, w // 2, h))          # red on the stored left
    exif = Image.Exif()
    exif[ExifTags.Base.Orientation] = 6                # turn 90 degrees clockwise to show
    exif[ExifTags.Base.Make] = "SyntheticCam"
    raw = io.BytesIO()
    img.save(raw, "JPEG", exif=exif)
    data, out_w, out_h = gp.clean_photo(raw.getvalue())
    assert (out_w, out_h) == (gp.MAX_EDGE * 3 // 4, gp.MAX_EDGE)
    done = Image.open(io.BytesIO(data))
    assert not done.getexif() and b"SyntheticCam" not in data
    top, bottom = done.getpixel((out_w // 2, 10)), done.getpixel((out_w // 2, out_h - 10))
    assert top[0] > 200 > top[2] and bottom[2] > 200 > bottom[0]


def test_a_large_transparent_palette_png_still_flattens_onto_white():
    img = Image.new("P", (3200, 2400), 0)
    img.putpalette([0, 0, 0, 0, 128, 0])
    img.paste(1, (1600, 0, 3200, 2400))
    raw = io.BytesIO()
    img.save(raw, "PNG", transparency=0)
    data, w, h = gp.clean_photo(raw.getvalue())
    done = Image.open(io.BytesIO(data))
    assert (w, h) == (gp.MAX_EDGE, gp.MAX_EDGE * 3 // 4)
    assert min(done.getpixel((10, h // 2))) > 250                        # was transparent
    assert done.getpixel((w - 10, h // 2))[1] > 110 > done.getpixel((w - 10, h // 2))[0]


# The server runs each upload on one of many long-lived pool threads, and a
# thread keeps memory it has freed. Threads that end after one photo (above)
# hide that, so this goes through the pool the routes use and leaves it alive.
_POOLED = r"""
import asyncio, json, sys, types
sys.modules["asyncpg"] = types.SimpleNamespace(Pool=object)
from fastapi.concurrency import run_in_threadpool
import app.routers.guest_photos as gp

def mb(key):
    with open("/proc/self/status") as f:
        for line in f:
            if line.startswith(key):
                return int(line.split()[1]) / 1024

raw = open(sys.argv[1], "rb").read()

async def upload():                       # the decoding the guest route does
    data, w, h = await run_in_threadpool(gp.clean_photo, raw)
    await run_in_threadpool(gp.make_thumb, data)
    return [200, w, h]

async def main():
    with open("/proc/self/clear_refs", "w") as f:
        f.write("5")
    base, out = mb("VmRSS"), []
    for _ in range(int(sys.argv[2])):
        out += await asyncio.gather(*[upload() for _ in range(gp.DECODE_QUEUE_MAX + 1)])
    print(json.dumps({"mb": mb("VmHWM") - base, "held": mb("VmRSS") - base, "out": out}))

asyncio.run(main())
"""


def test_a_full_queue_on_live_pool_threads_stays_within_the_budget(tmp_path):
    if not os.path.exists("/proc/self/clear_refs"):
        pytest.skip("peak memory is read from /proc (Linux, as CI and the server are)")
    p = _picture(tmp_path / "c.jpg", CAMERA["12mp"], quality=85)
    rounds = 1
    r = subprocess.run([sys.executable, "-c", _POOLED, str(p), str(rounds)], cwd=BACKEND,
                       capture_output=True, text=True, check=True)
    got = json.loads(r.stdout)
    assert [o[0] for o in got["out"]] == [200] * rounds * (gp.DECODE_QUEUE_MAX + 1)
    assert got["mb"] < DECODE_BUDGET_MB, f"+{got['mb']:.0f} MB peak, {got['held']:.0f} held"
    # Nine uploads must cost about what one does, not one share per thread.
    assert got["mb"] < DECODE_BUDGET_MB * 2 / 3, f"+{got['mb']:.0f} MB peak, {got['held']:.0f} held"
