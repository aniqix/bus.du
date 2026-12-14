"""Merge Gemini's coordinates (answer to tools/gemini-prompt.md) into the bus data.

Usage:  py tools/apply_gemini.py gemini-answer.json [data/buses.json]

Only "high" and "medium" confidence answers inside the greater Dhaka region are
applied, as "source": "gemini", "verified": false. Places that already have
coordinates are left alone. Everything skipped is listed so it can be checked by hand.
"""
import json, re, sys

ANSWER = sys.argv[1]
PATH = sys.argv[2] if len(sys.argv) > 2 else "data/buses.json"
BBOX = (23.2, 89.9, 24.3, 91.2)  # south, west, north, east

raw = open(ANSWER, encoding="utf-8").read()
raw = re.sub(r"^```(?:json)?\s*|\s*```$", "", raw.strip())  # tolerate a fenced code block
answer = json.loads(raw)

d = json.load(open(PATH, encoding="utf-8"))
places = d["places"]
applied, skipped = [], []

for pid, a in answer.items():
    p = places.get(pid)
    if p is None:
        skipped.append((pid, "unknown ID"))
    elif p.get("lat") is not None:
        skipped.append((pid, "already has coordinates"))
    elif a.get("lat") is None or a.get("lng") is None:
        skipped.append((pid, "not found"))
    elif a.get("confidence") not in ("high", "medium"):
        skipped.append((pid, f"confidence {a.get('confidence')}: {a.get('matched', '')}"))
    elif not (BBOX[0] <= a["lat"] <= BBOX[2] and BBOX[1] <= a["lng"] <= BBOX[3]):
        skipped.append((pid, "outside the Dhaka region"))
    else:
        p.update({"lat": round(a["lat"], 5), "lng": round(a["lng"], 5), "source": "gemini", "verified": False})
        applied.append(pid)

json.dump(d, open(PATH, "w", encoding="utf-8", newline="\n"), ensure_ascii=False, indent=2)
print(f"Applied {len(applied)}.")
for pid, why in skipped:
    print(f"  skipped {pid}: {why}")
print(f"Still missing: {sum(1 for p in places.values() if p.get('lat') is None)}")
