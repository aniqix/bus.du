# bus.du

Lal Bus is a finder for University of Dhaka (BRTC) student buses. It shows:

- **Next buses**, with a countdown, filtered by *to campus* or *from campus*
- **Where are you going?** Type a place in English or বাংলা to see which buses stop there and when the next one leaves
- **Nearest stop**, worked out from your phone's GPS
- **Each bus's** timetable, stop list and map, with every stop linked to Google Maps

## Run it

The page loads `data/buses.json` with `fetch`, so it has to be served over HTTP. Opening the file by double-clicking it won't work:

```
py -m http.server 8000
```

Then open http://localhost:8000.

It's a plain static site, so it also works on GitHub Pages.

## Data: `data/buses.json`

| Key | What it holds |
| --- | --- |
| `meta.serviceDays` | Weekdays with regular service (0 = Sunday … 6 = Saturday) |
| `meta.holidays` | Dates (`YYYY-MM-DD`) the university is closed; only holiday trips run |
| `meta.announcement` | Banner text, or `null` |
| `meta.reportFormUrl` | Google Form pre-filled link for reporting a wrong pin, or `null` |
| `places.<id>` | One entry per stop: `nameBn`, `nameEn`, optional `hintBn`/`hintEn`, `lat`/`lng`, `source` (`manual`, `osm`, `gemini`), `verified`, `aliases` (other spellings used in the route sheets) |
| `buses[].stops.up` / `.down` | Ordered place IDs toward campus and away from campus |
| `buses[].trips[]` | `dir` (`up`/`down`), `time` (24 h `HH:MM`, Dhaka time), and optionally `from`/`to` (place IDs), `service` (`regular`, `holiday`, `both`), `days`, `deck`, `staff`, `note`, `busNo` |

Places with the same name in different areas get different IDs, e.g. `signboard-ctg` and `signboard-gazipur`.

## Filling in stop coordinates

1. `py tools/geocode.py` looks up every place that has a `geocode` query and no coordinates on OpenStreetMap.
2. For what's left, paste `tools/gemini-prompt.md` into Gemini and save its JSON answer, e.g. as `gemini-answer.json`.
3. `py tools/apply_gemini.py gemini-answer.json` merges the high- and medium-confidence answers.

Every pin stays `"verified": false` until someone checks it on the ground.
