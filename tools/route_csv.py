"""Edit a bus route's stops, coordinates and travel times in a spreadsheet.

    py tools/route_csv.py export srabon falguni      -> data/csv/srabon.csv, data/csv/falguni.csv
    py tools/route_csv.py import data/csv/srabon.csv -> updates data/buses.json

CSV columns (one row per stop, per direction):
  direction    up (towards campus) or down (from campus)
  order        position along the route; rows are sorted by it, so you can reorder freely.
               A row with no order is left off the route (e.g. a stop skipped for now)
  stop_id      leave as is; blank for a new stop (an ID is made from name_en)
  name_bn      Bangla name
  name_en      English name
  coordinates  "23.72700, 90.43700" (right-click the spot in Google Maps and click the numbers
               to copy them) or a Google Maps link containing them. Once per stop is enough.
  min_minutes  fewest minutes after the bus leaves the FIRST stop of this direction
  max_minutes  most minutes after it leaves the first stop
  verified     yes if you are sure of the pin (e.g. you have stood there)
  notes        landmark hint shown under the stop name, e.g. "next to the police box"

Deleting a row removes that stop from that direction.
"""
import csv, json, re, sys
from pathlib import Path

DATA = Path("data/buses.json")
CSV_DIR = Path("data/csv")
COLS = ["direction", "order", "stop_id", "name_bn", "name_en", "coordinates",
        "min_minutes", "max_minutes", "verified", "notes"]


def load():
    return json.loads(DATA.read_text(encoding="utf-8"))


def save(d):
    DATA.write_text(json.dumps(d, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n")


def bus_by_id(d, bus_id):
    bus = next((b for b in d["buses"] if b["id"] == bus_id), None)
    if not bus:
        sys.exit(f"No bus with id {bus_id!r}. Known: {', '.join(b['id'] for b in d['buses'])}")
    return bus


def export(bus_ids):
    d = load()
    CSV_DIR.mkdir(parents=True, exist_ok=True)
    for bus_id in bus_ids:
        bus = bus_by_id(d, bus_id)
        timing = bus.get("timing", {})
        out = CSV_DIR / f"{bus_id}.csv"
        # utf-8-sig so Excel shows Bangla correctly
        with out.open("w", encoding="utf-8-sig", newline="") as f:
            w = csv.writer(f)
            w.writerow(COLS)
            for direction in ("up", "down"):
                for i, pid in enumerate(bus["stops"][direction], 1):
                    p = d["places"][pid]
                    t = timing.get(direction, {}).get(pid)
                    coords = f"{p['lat']}, {p['lng']}" if p.get("lat") is not None else ""
                    w.writerow([direction, i, pid, p["nameBn"], p["nameEn"], coords,
                                t[0] if t else ("0" if i == 1 else ""),
                                t[1] if t else ("0" if i == 1 else ""),
                                "yes" if p.get("verified") else "",
                                p.get("hintEn", "")])
        print(f"wrote {out}")


def parse_coords(s):
    s = s.strip()
    if not s:
        return None
    m = (re.search(r"@(-?\d+\.\d+),(-?\d+\.\d+)", s)            # .../@23.72,90.43,17z
         or re.search(r"[?&](?:q|query|ll)=(-?\d+\.\d+),\s*(-?\d+\.\d+)", s)
         or re.search(r"!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)", s)
         or re.fullmatch(r"\(?\s*(-?\d+\.\d+)\s*[, ]\s*(-?\d+\.\d+)\s*\)?", s))
    if not m:
        raise ValueError(f"can't read coordinates from {s!r}")
    lat, lng = float(m.group(1)), float(m.group(2))
    if not (20 <= lat <= 27 and 88 <= lng <= 93):
        raise ValueError(f"{lat}, {lng} is not in Bangladesh (lat and lng swapped?)")
    return round(lat, 6), round(lng, 6)


def slug(s):
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


def import_csv(paths):
    d = load()
    problems = []
    for path in map(Path, paths):
        bus = bus_by_id(d, path.stem)
        with path.open(encoding="utf-8-sig", newline="") as f:
            rows = [r for r in csv.DictReader(f) if any((v or "").strip() for v in r.values())]
        seqs = {"up": [], "down": []}
        timing = {"up": {}, "down": {}}
        for n, r in enumerate(rows, 2):
            r = {k: (v or "").strip() for k, v in r.items()}
            where = f"{path.name} line {n}"
            direction = r["direction"].lower()
            if direction not in seqs:
                problems.append(f"{where}: direction must be up or down, got {r['direction']!r}")
                continue
            pid = r["stop_id"] or slug(r["name_en"] or r["name_bn"])
            if not pid:
                problems.append(f"{where}: a new stop needs a name_en")
                continue
            if not r["order"]:
                problems.append(f"{where}: {pid} has no order, so it was left off the {direction} route")
                continue
            if pid not in d["places"] and not (r["name_bn"] or r["name_en"]):
                problems.append(f"{where}: new stop {pid} needs name_bn and name_en")
            p = d["places"].setdefault(pid, {"nameBn": "", "nameEn": "", "lat": None, "lng": None,
                                             "source": None, "verified": False, "aliases": []})
            if r["name_bn"]: p["nameBn"] = r["name_bn"]
            if r["name_en"]: p["nameEn"] = r["name_en"]
            if r["notes"]: p["hintEn"] = r["notes"]
            try:
                c = parse_coords(r["coordinates"])
            except ValueError as e:
                problems.append(f"{where}: {e}")
                c = None
            if c:
                p.update({"lat": c[0], "lng": c[1], "source": "manual"})
            if r["verified"]:
                p["verified"] = r["verified"].lower() in ("yes", "y", "true", "1", "হ্যাঁ")
            try:
                order = float(r["order"])
            except ValueError:
                problems.append(f"{where}: order {r['order']!r} is not a number")
                order = len(seqs[direction]) + 1
            seqs[direction].append((order, pid))
            if r["min_minutes"] or r["max_minutes"]:
                try:
                    lo = int(r["min_minutes"] or r["max_minutes"])
                    hi = int(r["max_minutes"] or r["min_minutes"])
                    if lo > hi:
                        problems.append(f"{where}: min_minutes {lo} is more than max_minutes {hi}")
                    timing[direction][pid] = [lo, hi]
                except ValueError:
                    problems.append(f"{where}: minutes must be whole numbers")
        for direction, seq in seqs.items():
            ids = [pid for _, pid in sorted(seq, key=lambda x: x[0])]
            if not ids:
                continue
            bus["stops"][direction] = ids
            # keep times in route order and flag ones that go backwards
            ordered = {pid: timing[direction][pid] for pid in ids if pid in timing[direction]}
            last = None
            for pid, (lo, _) in ordered.items():
                if last is not None and lo < last:
                    problems.append(f"{path.name} ({direction}): {pid} is reached sooner than the stop before it")
                last = lo
            bus.setdefault("timing", {})[direction] = ordered
        pins = sum(1 for s in bus["stops"]["up"] + bus["stops"]["down"] if d["places"][s].get("lat") is not None)
        print(f"{bus['id']}: up {len(bus['stops']['up'])} stops, down {len(bus['stops']['down'])} stops, "
              f"{len(timing['up']) + len(timing['down'])} times, {pins} stop rows with GPS")
    # trips must still start/end at stops that exist
    for b in d["buses"]:
        for t in b["trips"]:
            for k in ("from", "to"):
                if t.get(k) and t[k] not in d["places"]:
                    problems.append(f"{b['id']} {t['time']}: {k} {t[k]!r} no longer exists")
    save(d)
    if problems:
        print("\nCheck these:")
        for p in problems:
            print("  -", p)


if __name__ == "__main__":
    if len(sys.argv) < 3 or sys.argv[1] not in ("export", "import"):
        sys.exit(__doc__)
    (export if sys.argv[1] == "export" else import_csv)(sys.argv[2:])
