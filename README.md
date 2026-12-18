# bus.du

Lal Bus (লাল বাস) is a finder for University of Dhaka (BRTC) student buses, in Bangla by default with an English toggle. It shows:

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

It's a plain static site, so it also works on GitHub Pages: in the repository's **Settings → Pages**, set **Source** to *Deploy from a branch*, branch `main`, folder `/ (root)`. The site then appears at `https://<user>.github.io/bus.du/`.

## Offline and installing

`sw.js` keeps a copy of the page and the timetable, so the site still opens with no signal and says how old its data is. On a phone, "Add to Home screen" installs it like an app (`manifest.webmanifest`, `icons/`).

When you change `css/style.css` or `js/app.js`, bump their `?v=` number in `index.html` and in the `SHELL` list in `sw.js`, and bump `VERSION` in `sw.js`. Changes to `data/buses.json` need none of this; it's always fetched fresh when online.

## Link previews

When the link is shared on WhatsApp, Messenger or Telegram, the chat shows `icons/og.png` with the title and description from the `og:` tags in `index.html` and `contribute.html`. Those tags hold the full site address (`https://aniqix.github.io/bus.du/`); change them if the site moves to another address. The image draws every route from the pins in `data/buses.json`, so redraw it after routes change (needs Microsoft Edge or Google Chrome):

```
py tools/og_image.py
```

Messenger keeps a preview it has already shown; to refresh one, paste the link into Facebook's [Sharing Debugger](https://developers.facebook.com/tools/debug/) and press **Scrape Again**.

## Data: `data/buses.json`

| Key | What it holds |
| --- | --- |
| `meta.serviceDays` | Weekdays with regular service (0 = Sunday … 6 = Saturday) |
| `meta.holidays` | Dates (`YYYY-MM-DD`) the university is closed; only holiday trips run |
| `meta.announcement` | Banner text, or `null` |
| `meta.contribFormUrl` | Pre-filled link of the stop-submission Google Form (answers `BUS`, `DIR`, `STOP_ID`, `STOP_NAME`, `LOCATION`, `MINUTES`, `MESSAGE`), or `null` to keep submissions closed |
| `places.<id>` | One entry per stop: `nameBn`, `nameEn`, optional `hintBn`/`hintEn`, `lat`/`lng`, `source` (`manual`), `verified`, `aliases` (other spellings used in the route sheets) |
| `buses[].stops.up` / `.down` | Ordered place IDs toward campus and away from campus |
| `buses[].timing.up` / `.down` | `{placeId: [min, max]}` minutes after the bus leaves the first stop of that direction |
| `buses[].trips[]` | `dir` (`up`/`down`), `time` (24 h `HH:MM`, Dhaka time), and optionally `from`/`to` (place IDs), `service` (`regular`, `holiday`, `both`), `days`, `deck`, `staff`, `note`, `busNo` |

Places with the same name in different areas get different IDs, e.g. `signboard-ctg` and `signboard-gazipur`.

## Stop coordinates and travel times

Coordinates and minutes between stops are entered by hand, one spreadsheet per bus:

1. `py tools/route_csv.py export srabon` writes `data/csv/srabon.csv` (any bus ID works).
2. Fill it in as described in [data/csv/HOW-TO-FILL.md](data/csv/HOW-TO-FILL.md).
3. `py tools/route_csv.py import data/csv/srabon.csv` updates `data/buses.json` and lists anything that looks wrong.

### From students

`contribute.html` lets students pin stops on a map and send travel times and route changes to a Google Form. `tools/review_submissions.py` turns the form's sheet into route CSVs for review. Setup and review steps: [data/csv/HOW-TO-REVIEW.md](data/csv/HOW-TO-REVIEW.md). The page and its links stay closed until `meta.contribFormUrl` is set.

A bus with no coordinates shows no map. Where minutes are filled in, the site shows an estimated time at each stop.
