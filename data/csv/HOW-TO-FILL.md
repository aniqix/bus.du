# Filling in a route CSV

Each file here (`srabon.csv`, `falguni.csv`, `boshonto.csv`) is one bus route. Open it in Excel or Google Sheets (File → Import), fill it in, save it as CSV with the same name and send it back.

Each row is one stop. Rows marked `up` are the trip towards campus, rows marked `down` the trip from campus.

## Columns

| Column | What to put |
| --- | --- |
| `direction` | Leave as is: `up` (to campus) or `down` (from campus) |
| `order` | The stop's position along the route. If my order is wrong, change the numbers; `3.5` puts a stop between 3 and 4 |
| `stop_id` | Leave as is. Leave it empty for a stop you add |
| `name_bn`, `name_en` | Fix the spelling if it's wrong |
| `coordinates` | In Google Maps, right-click the exact spot where the bus stops, then click the numbers at the top of the menu (e.g. `23.72700, 90.43700`) to copy them, and paste. A Google Maps link to the spot works too. A stop that appears in both `up` and `down` only needs it once |
| `min_minutes`, `max_minutes` | Fewest and most minutes after the bus leaves the **first stop of that direction**. The first stop is `0`. Example: Mugda Stadium `0`, `0` and Boddho Mondir `3`, `5` |
| `verified` | `yes` if you're sure of the pin, for example you've stood there |
| `notes` | A landmark that helps find the stop, e.g. `next to the police box` |

## Also allowed

- **Add a stop:** add a row with `direction`, `order`, `name_bn`, `name_en` and leave `stop_id` empty.
- **Remove a stop:** delete the row.
- **Leave a cell blank:** if you don't know a value, leave it out. Times and pins can be added later.

If some trips start partway along the route (e.g. Srabon's 7:55 leaves from Mugda Garments), still count the minutes from the first stop in the list. The site works out the times for those trips itself.
