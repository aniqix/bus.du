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
| `meta.serviceDays` | Days the buses run (0 = Sunday … 6 = Saturday) |
| `places` | Stops that have GPS: `name`, `nameBn`, `lat`, `lng`, `aliases`. A route stop whose name matches a place (or one of its aliases) gets a GPS pin |
| `buses[].stops.up` / `.down` | Ordered stop names toward campus and away from campus |
| `buses[].trips[]` | `dir` (`up`/`down`), `time` (24 h `HH:MM`, Dhaka time), and optionally `from`, `to`, `deck`, `staff`, `note`, `busNo` |

To add GPS for a stop, add an entry under `places` whose `name`, `nameBn` or one of its `aliases` matches the stop text exactly.
