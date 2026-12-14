"""Fill in missing stop coordinates from OpenStreetMap (Nominatim).

Usage:  py tools/geocode.py [data/buses.json]

Only places with a "geocode" query and no lat/lng are looked up. A result is
kept only if it lies in the greater Dhaka region and its name contains the
first word of the query; it is stored with "source": "osm", "verified": false.
Afterwards every route is checked for pins far from both neighbours; those are
reported (and cleared) so they can be fixed by hand or with Gemini.

Nominatim policy: max 1 request per second, identify the client.
"""
import json, math, sys, time, urllib.parse, urllib.request

PATH = sys.argv[1] if len(sys.argv) > 1 else "data/buses.json"
UA = "bus-du-geocoder/1.0 (+https://github.com/aniqix/bus.du)"
BBOX = (23.2, 89.9, 24.3, 91.2)  # south, west, north, east
OUTLIER_KM = 12


def lookup(query):
    url = "https://nominatim.openstreetmap.org/search?" + urllib.parse.urlencode(
        {"q": query, "format": "jsonv2", "countrycodes": "bd", "limit": 3})
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=20) as r:
        return json.load(r)


def km(a, b):
    R, rad = 6371, math.pi / 180
    dlat, dlng = (b[0] - a[0]) * rad, (b[1] - a[1]) * rad
    h = math.sin(dlat / 2) ** 2 + math.cos(a[0] * rad) * math.cos(b[0] * rad) * math.sin(dlng / 2) ** 2
    return 2 * R * math.asin(math.sqrt(h))


def main():
    d = json.load(open(PATH, encoding="utf-8"))
    places = d["places"]
    todo = [(pid, p) for pid, p in places.items() if p.get("lat") is None and p.get("geocode")]
    print(f"{len(todo)} places to geocode")
    failed = []
    for i, (pid, p) in enumerate(todo, 1):
        q = p["geocode"]
        key = q.split(",")[0].split()[0].lower()
        try:
            hits = lookup(q)
        except Exception as e:  # network hiccup: leave for next run
            print(f"  ! {pid}: {e}")
            failed.append(pid)
            time.sleep(1.1)
            continue
        hit = next((h for h in hits
                    if BBOX[0] <= float(h["lat"]) <= BBOX[2] and BBOX[1] <= float(h["lon"]) <= BBOX[3]
                    and key in h["display_name"].lower()), None)
        if hit:
            p.update({"lat": round(float(hit["lat"]), 5), "lng": round(float(hit["lon"]), 5),
                      "source": "osm", "verified": False})
            print(f"[{i}/{len(todo)}] ok   {pid}: {hit['display_name'][:70]}")
        else:
            failed.append(pid)
            print(f"[{i}/{len(todo)}] miss {pid}")
        time.sleep(1.1)

    # Outliers: an OSM pin far from both of its route neighbours is probably the wrong place
    outliers = set()
    for b in d["buses"]:
        for seq in b["stops"].values():
            pts = [(pid, places[pid]) for pid in seq]
            for j, (pid, p) in enumerate(pts):
                if p.get("source") != "osm" or p.get("lat") is None:
                    continue
                me = (p["lat"], p["lng"])
                near = [(q["lat"], q["lng"]) for _, q in (pts[j - 1:j] + pts[j + 1:j + 2]) if q.get("lat") is not None]
                if near and min(km(me, n) for n in near) > OUTLIER_KM:
                    outliers.add(pid)
    for pid in outliers:
        places[pid].update({"lat": None, "lng": None, "source": None})

    json.dump(d, open(PATH, "w", encoding="utf-8", newline="\n"), ensure_ascii=False, indent=2)
    missing = sorted(pid for pid, p in places.items() if p.get("lat") is None)
    print(f"\nDone. Outliers cleared: {sorted(outliers)}")
    print(f"Still missing ({len(missing)}): {missing}")


if __name__ == "__main__":
    main()
