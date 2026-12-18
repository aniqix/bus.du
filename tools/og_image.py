"""Draw the link-preview image (icons/og.png, 1200x630) that WhatsApp, Messenger and Telegram show
under a shared link. The route map is drawn from the pins in data/buses.json, so run this again
when routes change:

    py tools/og_image.py

It writes an HTML page and screenshots it with Microsoft Edge or Google Chrome in headless mode,
because a browser shapes Bangla text correctly (Pillow without libraqm does not)."""
import json, math, shutil, subprocess, tempfile, time
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "icons" / "og.png"
W, H = 1200, 630
CARD = (640, 56, 504, 518)  # x, y, width, height of the map card
RED, INK, INK2, MUTED = "#c8102e", "#1f1b16", "#5e554a", "#776e62"
BN = str.maketrans("0123456789", "০১২৩৪৫৬৭৮৯")
# far ends worth naming on the map, by what people call those areas
AREAS = {"shibbari": "গাজীপুর", "nabinagar-savar": "সাভার", "itakhola": "নরসিংদী",
         "mawa-ghat": "মাওয়া", "chashara": "নারায়ণগঞ্জ"}
BUS = ("M6 3h12a3 3 0 0 1 3 3v11a2 2 0 0 1-2 2v1.5a1.5 1.5 0 0 1-3 0V19H8v1.5a1.5 1.5 0 0 1-3 0V19a2 2 0 0 1-2-2V6"
       "a3 3 0 0 1 3-3Zm-1 4v4h14V7H5Zm2 7.25a1.25 1.25 0 1 0 0 2.5 1.25 1.25 0 0 0 0-2.5Zm10 0a1.25 1.25 0 1 0 0 2.5"
       " 1.25 1.25 0 0 0 0-2.5Z")


def find_browser():
    for name in ("msedge", "chrome", "google-chrome", "chromium",
                 r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
                 r"C:\Program Files\Google\Chrome\Application\chrome.exe",
                 "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"):
        found = shutil.which(name) or (name if Path(name).exists() else None)
        if found:
            return found
    raise SystemExit("Needs Microsoft Edge or Google Chrome to render the image")


def svg_map(d):
    """All bus routes (to-campus direction) as red lines meeting at campus, fitted into the card."""
    places = d["places"]
    routes = [[(places[s]["lat"], places[s]["lng"]) for s in b["stops"]["up"] if places[s].get("lat") is not None]
              for b in d["buses"]]
    routes = [r for r in routes if len(r) > 1]
    pts = [p for r in routes for p in r]
    lat0, lat1 = min(p[0] for p in pts), max(p[0] for p in pts)
    lng0, lng1 = min(p[1] for p in pts), max(p[1] for p in pts)
    k = math.cos(math.radians((lat0 + lat1) / 2))  # keep distances true east-west
    _, _, w, h = CARD
    pad = 64
    s = min((w - 2 * pad) / ((lng1 - lng0) * k), (h - 2 * pad) / (lat1 - lat0))
    ox = (w - (lng1 - lng0) * k * s) / 2
    oy = (h - (lat1 - lat0) * s) / 2
    xy = lambda lat, lng: (round(ox + (lng - lng0) * k * s, 1), round(oy + (lat1 - lat) * s, 1))

    campus = places.get("du-campus") or places[d["buses"][0]["stops"]["up"][-1]]
    cx, cy = xy(campus["lat"], campus["lng"])
    out = []
    for km in (10, 20, 30):  # distance rings around campus, labelled at the bottom; a degree of latitude is about 111 km
        r = round(km / 111 * s, 1)
        out.append(f'<circle class="ring" cx="{cx}" cy="{cy}" r="{r}"/>')
        if km < 30:  # the outer label would sit on the Mawa label
            out.append(f'<text class="ring-label" x="{cx + 12}" y="{round(cy + r + 6)}" text-anchor="middle">{f"{km} কিমি".translate(BN)}</text>')
    out += [f'<polyline points="{" ".join(f"{x},{y}" for x, y in map(lambda p: xy(*p), r))}"/>' for r in routes]
    # end dots only for the longer routes; the short city ones would pile up on campus
    ends = {xy(*r[0]) for r in routes}
    out += [f'<circle class="end" cx="{x}" cy="{y}" r="6"/>' for x, y in ends if math.dist((x, y), (cx, cy)) > 90]
    for pid, label in AREAS.items():
        p = places.get(pid)
        if p and p.get("lat") is not None:
            x, y = xy(p["lat"], p["lng"])
            right = x > w / 2
            out.append(f'<text x="{x - 14 if right else x + 14}" y="{y + 7}" text-anchor="{"end" if right else "start"}">{label}</text>')
    out.append(f'<circle class="campus" cx="{cx}" cy="{cy}" r="13"/>')
    svg = f'<svg width="{w}" height="{h}" viewBox="0 0 {w} {h}">{"".join(out)}</svg>'
    return svg + f'<div class="campus-label" style="left:{cx + 16}px; top:{cy - 54}px">ঢাবি ক্যাম্পাস</div>'


def page(d):
    stops = {s for b in d["buses"] for dr in ("up", "down") for s in b["stops"][dr]}
    facts = f"{len(d['buses'])}টি বাস · {len(stops)}টি স্টপ · সময়সূচি আর ম্যাপ".translate(BN)
    x, y, w, h = CARD
    return f"""<!DOCTYPE html><html lang="bn"><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Anek+Bangla:wght@400;500;600&display=block" rel="stylesheet">
<style>
  html, body {{ margin: 0; width: {W}px; height: {H}px; overflow: hidden; }}
  body {{ position: relative; background: #f6f4f0; color: {INK}; font-family: "Anek Bangla", sans-serif; }}
  .text {{ position: absolute; left: 80px; top: 0; bottom: 72px; width: 520px; display: flex; flex-direction: column; justify-content: center; }}
  .mark {{ width: 76px; height: 76px; border-radius: 20px; background: {RED}; display: grid; place-items: center; margin-bottom: 24px; }}
  h1 {{ margin: 0; font-size: 128px; line-height: 1.05; font-weight: 600; }}
  .tag {{ margin: 12px 0 0; font-size: 46px; line-height: 1.25; font-weight: 500; }}
  .facts {{ margin: 20px 0 0; font-size: 27px; color: {INK2}; }}
  .foot {{ position: absolute; left: 80px; bottom: 56px; font-size: 24px; color: {MUTED}; }}
  .card {{ position: absolute; left: {x}px; top: {y}px; width: {w}px; height: {h}px; background: #fff;
          border: 1px solid rgba(31, 27, 22, 0.09); border-radius: 28px; overflow: hidden; }}
  polyline {{ fill: none; stroke: {RED}; stroke-width: 6; stroke-opacity: 0.55; stroke-linecap: round; stroke-linejoin: round; }}
  .ring {{ fill: none; stroke: rgba(31, 27, 22, 0.12); stroke-width: 1.5; stroke-dasharray: 3 7; }}
  .end {{ fill: #fff; stroke: {RED}; stroke-width: 3; }}
  .campus {{ fill: {RED}; stroke: #fff; stroke-width: 5; }}
  text {{ font-family: "Anek Bangla", sans-serif; font-size: 22px; fill: {INK2}; paint-order: stroke; stroke: #fff; stroke-width: 6px; stroke-linejoin: round; }}
  .ring-label {{ font-size: 17px; fill: {MUTED}; }}
  .campus-label {{ position: absolute; padding: 2px 12px; border-radius: 10px; background: #fff; font-size: 24px; font-weight: 600;
                   box-shadow: 0 1px 3px rgba(31, 27, 22, 0.18); white-space: nowrap; }}
</style></head><body>
  <div class="text">
    <div class="mark"><svg viewBox="0 0 24 24" width="44" height="44"><path fill="#fff" d="{BUS}"/></svg></div>
    <h1>লাল বাস</h1>
    <p class="tag">ঢাবির বাস কখন, কোথায়</p>
    <p class="facts">{facts}</p>
  </div>
  <div class="foot">Lal Bus · aniqix.github.io/bus.du</div>
  <div class="card">{svg_map(d)}</div>
</body></html>"""


def wait_for(path, timeout=90):
    """Edge's launcher on Windows returns at once and the browser writes the file later."""
    last, deadline = -1, time.time() + timeout
    while time.time() < deadline:
        size = path.stat().st_size if path.exists() else -1
        if size > 0 and size == last:
            return
        last = size
        time.sleep(1)
    raise SystemExit(f"the browser didn't write {path} within {timeout} s")


def main():
    d = json.loads((ROOT / "data" / "buses.json").read_text(encoding="utf-8"))
    OUT.unlink(missing_ok=True)
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:  # the browser may still hold its profile
        html = Path(tmp) / "og.html"
        html.write_text(page(d), encoding="utf-8")
        subprocess.run([find_browser(), "--headless", "--disable-gpu", "--hide-scrollbars", "--no-first-run",
                        f"--user-data-dir={Path(tmp) / 'profile'}", "--force-device-scale-factor=1",
                        f"--window-size={W},{H}", "--virtual-time-budget=10000",  # time for the web font
                        f"--screenshot={OUT}", html.as_uri()], check=True, timeout=120, capture_output=True)
        wait_for(OUT)
    img = Image.open(OUT)
    assert img.size == (W, H), f"rendered at {img.size}, expected {(W, H)}"
    assert len(img.convert("RGB").getcolors(1 << 20) or []) > 50, "image looks blank"
    print(f"wrote {OUT.relative_to(ROOT)}: {img.size[0]}x{img.size[1]}, {OUT.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
