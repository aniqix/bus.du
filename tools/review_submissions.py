"""Turn stop submissions from the Google Form into route CSVs you can check and import.

  py tools/review_submissions.py responses.csv

responses.csv is the form's Google Sheet downloaded as CSV (File > Download > .csv).
The sheet's columns must be titled as in data/csv/HOW-TO-REVIEW.md:
Bus, Direction, Stop ID, Stop name, Location, Minutes, Message.

For every bus that got submissions this writes data/csv/review/<bus>.csv in the same format
as data/csv/<bus>.csv (see HOW-TO-FILL.md), with the suggestions merged in:
  - a stop's location becomes the middle point of everyone's pins, ignoring pins more than
    150 m from the rest; it is marked verified once 3 or more pins agree within 50 m
  - a stop that is already verified keeps its location; a disagreement is listed instead
  - minutes come from the middle of what people reported
  - new stops are added after the stop people said they come after, with notes "NEW";
    give them both names before importing (the import needs name_en)
and data/csv/review/messages.md with every message, grouped by bus.

Nothing here changes buses.json. Check the review CSVs, then import them:
  py tools/route_csv.py import data/csv/review/srabon.csv
"""
import csv, math, re, statistics, sys
from collections import defaultdict
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from route_csv import COLS, load  # noqa: E402

OUT = Path("data/csv/review")
AGREE_M = 50
OUTLIER_M = 150
VERIFY_AT = 3
HEADERS = {"bus": "bus", "direction": "dir", "stop id": "stop_id", "stop name": "stop_name",
           "location": "location", "minutes": "minutes", "message": "message", "timestamp": "time"}


def meters(a, b):
    R = 6371000
    la1, la2 = math.radians(a[0]), math.radians(b[0])
    dla, dlo = la2 - la1, math.radians(b[1] - a[1])
    h = math.sin(dla / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin(dlo / 2) ** 2
    return 2 * R * math.asin(math.sqrt(h))


def read(path):
    with open(path, encoding="utf-8-sig", newline="") as f:
        rows = list(csv.DictReader(f))
    out = []
    for r in rows:
        x = {HEADERS[k.strip().lower()]: (v or "").strip() for k, v in r.items() if k and k.strip().lower() in HEADERS}
        if x.get("bus"):
            out.append(x)
    if rows and not out:
        sys.exit(f"No usable rows. Columns found: {list(rows[0])}. Expected: Bus, Direction, Stop ID, ...")
    return out


def coords(s):
    m = re.match(r"\s*(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)", s or "")
    if not m:
        return None
    lat, lng = float(m.group(1)), float(m.group(2))
    return (lat, lng) if 20 <= lat <= 27 and 88 <= lng <= 93 else None


def minutes(s):
    m = re.match(r"\s*(\d+)\s*-\s*(\d+)", s or "")
    return (int(m.group(1)), int(m.group(2))) if m else None


def consensus(points):
    """Middle point, how many pins agree with it, and the pins left out."""
    if not points:
        return None, 0, []
    mid = (statistics.median(p[0] for p in points), statistics.median(p[1] for p in points))
    kept = [p for p in points if meters(p, mid) <= OUTLIER_M]
    left_out = [p for p in points if p not in kept]
    if kept:
        mid = (statistics.median(p[0] for p in kept), statistics.median(p[1] for p in kept))
    agree = sum(1 for p in kept if meters(p, mid) <= AGREE_M)
    return (round(mid[0], 6), round(mid[1], 6)), agree, left_out


def main(path):
    d = load()
    buses = {b["id"]: b for b in d["buses"]}
    subs = read(path)
    by_bus = defaultdict(list)
    skipped = 0
    for s in subs:
        if s["bus"] in buses and s.get("dir") in ("up", "down"):
            by_bus[s["bus"]].append(s)
        else:
            skipped += 1

    OUT.mkdir(parents=True, exist_ok=True)
    report, messages = [], defaultdict(list)
    for bus_id, items in by_bus.items():
        bus = buses[bus_id]
        timing = bus.get("timing", {})
        rows = []  # [direction, order, stop_id, name_bn, name_en, coordinates, min, max, verified, notes]
        for direction in ("up", "down"):
            for i, pid in enumerate(bus["stops"][direction], 1):
                p = d["places"][pid]
                t = timing.get(direction, {}).get(pid)
                rows.append([direction, i, pid, p["nameBn"], p["nameEn"],
                             f"{p['lat']}, {p['lng']}" if p.get("lat") is not None else "",
                             t[0] if t else "", t[1] if t else "",
                             "yes" if p.get("verified") else "", p.get("hintEn", "")])

        groups = defaultdict(list)
        for s in items:
            if s.get("message"):
                messages[bus_id].append(f"- {s.get('time', '')} · {s['dir']} · {s.get('stop_name') or s.get('stop_id')}: {s['message']}")
            sid = s.get("stop_id", "")
            if sid.startswith("new"):
                after = sid.removeprefix("new after").strip() or "start"
                key = ("new", s["dir"], re.sub(r"\s+", " ", s.get("stop_name", "").lower()), after)
            else:
                key = ("old", s["dir"], sid, None)
            groups[key].append(s)

        for (kind, direction, sid, after), group in groups.items():
            pts = [c for c in (coords(s.get("location")) for s in group) if c]
            mins = [m for m in (minutes(s.get("minutes")) for s in group) if m]
            mid, agree, left_out = consensus(pts)
            label = f"{bus_id} {direction} {sid}"
            if left_out:
                report.append(f"{label}: left out {len(left_out)} pin(s) far from the others: {left_out}")
            mlo = statistics.median_low(m[0] for m in mins) if mins else None
            mhi = statistics.median_high(m[1] for m in mins) if mins else None

            if kind == "old":
                row = next((r for r in rows if r[0] == direction and r[2] == sid), None)
                if not row:
                    report.append(f"{label}: stop is no longer on this route; {len(group)} submission(s) skipped")
                    continue
                if mid:
                    have = coords(row[5])
                    if row[8] == "yes" and have:
                        gap = meters(have, mid)
                        if gap > AGREE_M:
                            report.append(f"{label}: verified pin, but {len(pts)} submission(s) put it {gap:.0f} m away at {mid[0]}, {mid[1]}")
                    else:
                        # a stop on both directions is one place: update every row of it
                        for r in rows:
                            if r[2] == sid:
                                r[5] = f"{mid[0]}, {mid[1]}"
                                r[8] = "yes" if agree >= VERIFY_AT else ""
                        report.append(f"{label}: location from {len(pts)} pin(s), {agree} agree{' -> verified' if agree >= VERIFY_AT else ''}")
                if mins and (row[6] == "" or len(mins) >= VERIFY_AT):
                    row[6], row[7] = mlo, mhi
                    report.append(f"{label}: minutes {mlo}-{mhi} from {len(mins)} report(s)")
            else:
                name = group[0].get("stop_name", "").strip()
                bn = bool(re.search(r"[ঀ-৿]", name))
                ref = next((r for r in rows if r[0] == direction and r[2] == after), None)
                order = (ref[1] + 0.5) if ref else 0.5
                rows.append([direction, order, "", name if bn else "", "" if bn else name,
                             f"{mid[0]}, {mid[1]}" if mid else "", mlo if mins else "", mhi if mins else "",
                             "yes" if agree >= VERIFY_AT else "",
                             f"NEW from {len(group)} submission(s): fill in name_bn and name_en, check order"])
                report.append(f"{label}: NEW stop {name!r} after {after}, {len(group)} submission(s)")

        rows.sort(key=lambda r: (r[0] != "up", float(r[1])))
        out = OUT / f"{bus_id}.csv"
        with out.open("w", encoding="utf-8-sig", newline="") as f:
            w = csv.writer(f)
            w.writerow(COLS)
            w.writerows(rows)
        print(f"wrote {out} ({len(items)} submission(s))")

    md = OUT / "messages.md"
    md.write_text("# Messages from submissions\n\n" + ("\n".join(
        f"## {bus_id}\n\n" + "\n".join(lines) + "\n" for bus_id, lines in messages.items()) or "None.\n"),
        encoding="utf-8")
    print(f"wrote {md}")
    if skipped:
        report.append(f"{skipped} row(s) skipped: unknown bus or direction")
    if report:
        print("\nWhat changed / check these:")
        for line in report:
            print("  -", line)


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
