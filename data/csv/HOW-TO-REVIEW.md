# Collecting stops from students

Students use **contribute.html** ("Help fix a stop") on the site. They pick a bus, direction and
stop, drop a pin on the map (or tap "I'm here now"), and can add travel minutes and a message.
The page sends each answer to a Google Form you own, and the answers pile up in its Google Sheet.
Nothing reaches the site until you review it.

## One-time setup: the Google Form

1. Create a new form at forms.google.com. Any title, e.g. "Lal Bus stop submissions".
2. Add **7 questions, all "Short answer"**, titled exactly like this and in this order:

   | Question title | Dummy answer for step 4 |
   |---|---|
   | Bus | `BUS` |
   | Direction | `DIR` |
   | Stop ID | `STOP_ID` |
   | Stop name | `STOP_NAME` |
   | Location | `LOCATION` |
   | Minutes | `MINUTES` |
   | Message | `MESSAGE` |

   Leave every question **not required**.
3. In **Settings**:
   - Responses → **Collect email addresses: Do not collect**
   - Responses → **Limit to 1 response: off** (students should be able to send many stops)
   - Make sure nothing requires signing in.
4. Get the pre-filled link: the **⋮** menu (top right) → **Get pre-filled link**. Type the dummy
   answer from the table into each question (exactly `BUS`, `DIR` and so on, in capitals),
   click **Get link**, then **Copy link**.
5. Send that link to Claude, or paste it into `data/buses.json` as `"contribFormUrl": "<link>"` in
   `meta`, and push. The "Help fix a stop" link then appears in the site's footer and next to
   every stop in a bus's timetable.
6. In the form's **Responses** tab, click **Link to Sheets** to create the sheet.

## Reviewing submissions

1. Open the sheet → **File → Download → Comma-separated values (.csv)**.
2. Run:

   ```
   py tools/review_submissions.py "C:\Users\<you>\Downloads\<sheet name>.csv"
   ```

   It writes `data/csv/review/<bus>.csv` for each bus that got submissions (same columns as the
   CSVs in HOW-TO-FILL.md) and `data/csv/review/messages.md`, and prints what it changed:
   - a stop's location is the middle of everyone's pins, ignoring pins more than 150 m from the
     rest. It's marked **verified once 3 or more pins agree within 50 m**.
   - a stop that's already verified is never moved; a disagreement is printed instead.
   - minutes are the middle of what people reported.
   - new stops are added after the stop people chose, with notes starting "NEW". **Give them a
     `name_bn` and `name_en`** (the import needs the English name) and check the order.
3. Open the review CSVs and fix anything that looks wrong. Read `messages.md` for route changes;
   those you apply by hand (or tell Claude).
4. Import, then commit and push as usual:

   ```
   py tools/route_csv.py import data/csv/review/falguni.csv
   ```

The review folder and downloaded responses are not committed to git.

You can run the review on the whole sheet every time: more submissions only make the middle
point better.
