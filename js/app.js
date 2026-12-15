/* Lal Bus — University of Dhaka bus finder.
   All data comes from data/buses.json. Times are Dhaka local time. */
(() => {
  "use strict";

  const TZ = "Asia/Dhaka";
  const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const PAGE = 12;

  const state = {
    data: null,
    dir: "all",
    shown: PAGE,
  };

  const $ = (sel) => document.querySelector(sel);

  /* ---------- helpers ---------- */

  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const BN_DIGITS = "০১২৩৪৫৬৭৮৯";

  /** Lowercase, Bangla digits -> ASCII, punctuation -> spaces. "মিরপুর-১০" and "Mirpur 10" share digits. */
  const norm = (s) => String(s ?? "")
    .toLowerCase()
    .normalize("NFC")
    .replace(/[০-৯]/g, (c) => String(BN_DIGITS.indexOf(c)))
    .replace(/[()\[\].,\-–/]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const toMin = (hhmm) => {
    const [h, m] = hhmm.split(":").map(Number);
    return h * 60 + m;
  };

  const fmt12 = (hhmm) => {
    let [h, m] = hhmm.split(":").map(Number);
    const ap = h >= 12 ? "PM" : "AM";
    h = h % 12 || 12;
    return `${h}:${String(m).padStart(2, "0")} ${ap}`;
  };

  /** Minutes since midnight -> "7:05 AM". */
  const fmtMin = (m) => {
    m = ((m % 1440) + 1440) % 1440;
    return fmt12(`${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`);
  };

  /** Current Dhaka time as { day (0=Sun), min (minutes since midnight), label } */
  function dhakaNow() {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: TZ, weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    }).formatToParts(new Date());
    const get = (t) => parts.find((p) => p.type === t).value;
    const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
    const min = Number(get("hour")) * 60 + Number(get("minute"));
    return { day, min };
  }

  function eta(minutes) {
    if (minutes <= 0) return "now";
    if (minutes < 60) return `in ${minutes} min`;
    const h = Math.floor(minutes / 60), m = minutes % 60;
    return m ? `in ${h} h ${m} min` : `in ${h} h`;
  }

  /* ---------- service days & holidays ---------- */

  /** Dhaka calendar date `offset` days from today, as "YYYY-MM-DD". */
  function dhakaDate(offset = 0) {
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date()); // YYYY-MM-DD
    const [y, m, d] = today.split("-").map(Number);
    return new Date(Date.UTC(y, m - 1, d + offset)).toISOString().slice(0, 10);
  }

  /** Off day = university holiday or a weekday outside meta.serviceDays (e.g. Friday). */
  const isOffDay = (day, date) =>
    (state.data.meta.holidays || []).includes(date) || !state.data.meta.serviceDays.includes(day);

  /** Does this trip run on the given weekday/date? trip.service: "regular" (default) | "holiday" | "both". */
  function runsOn(trip, day, date) {
    if (trip.days && !trip.days.includes(day)) return false;
    const service = trip.service || "regular";
    if (service === "both") return true;
    return isOffDay(day, date) ? service === "holiday" : service === "regular";
  }

  /* ---------- places ---------- */

  const place = (id) => state.data.places[id] || null;
  const placeName = (id) => place(id)?.nameEn ?? id;

  function stopLabel(id) {
    const p = place(id);
    if (!p) return esc(id);
    return `${esc(p.nameEn)}<span class="bn">${esc(p.nameBn)}</span>`;
  }

  function mapUrl(id) {
    const p = place(id);
    const q = p && p.lat != null ? `${p.lat},${p.lng}` : `${p ? p.nameEn : id}, Bangladesh`;
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
  }

  /** Every name a place is known by. */
  const namesFor = (id) => {
    const p = place(id);
    return p ? [p.nameEn, p.nameBn, ...(p.aliases || [])] : [id];
  };

  /* ---------- stops along a trip ---------- */

  /** Index range of the route this trip actually covers (it may start or end mid-route). */
  function tripSpan(bus, trip) {
    const seq = bus.stops[trip.dir];
    const s = trip.from && seq.includes(trip.from) ? seq.indexOf(trip.from) : 0;
    const e = trip.to && seq.includes(trip.to) ? seq.indexOf(trip.to) : seq.length - 1;
    return { seq, s, e };
  }

  function passes(bus, trip, stopId) {
    const { seq, s, e } = tripSpan(bus, trip);
    const i = seq.indexOf(stopId);
    return i < 0 ? trip.from === stopId || trip.to === stopId : i >= s && i <= e;
  }

  /** Estimated time window at a stop, from buses[].timing (minutes after the route's first stop). */
  function arrival(bus, trip, stopId) {
    const tm = bus.timing?.[trip.dir] || {};
    const { seq, s } = tripSpan(bus, trip);
    const start = seq[s];
    if (stopId === start || !tm[stopId] || !passes(bus, trip, stopId)) return null;
    const base = tm[start] || [0, 0];
    const t = toMin(trip.time);
    const lo = t + tm[stopId][0] - base[0];
    const hi = Math.max(lo, t + tm[stopId][1] - base[1]);
    return lo === hi ? `≈ ${fmtMin(lo)}` : `≈ ${fmtMin(lo)}–${fmtMin(hi)}`;
  }

  /** "+3–5 min" from the first stop of this direction, or "". */
  function offsetLabel(bus, dir, stopId) {
    const t = bus.timing?.[dir]?.[stopId];
    if (!t || (t[0] === 0 && t[1] === 0)) return "";
    return t[0] === t[1] ? `+${t[0]} min` : `+${t[0]}–${t[1]} min`;
  }

  const dirLabel = (dir) => state.data.meta.directions[dir];
  const dirTag = (dir) => `<span class="tag tag-${dir}">${dir === "up" ? "To campus" : "From campus"}</span>`;

  function tripWhere(bus, t) {
    if (t.dir === "up") return `From ${esc(placeName(t.from || bus.stops.up[0]))} → Campus`;
    const from = t.from ? esc(placeName(t.from)) : "Campus";
    const to = esc(placeName(t.to || bus.stops.down[bus.stops.down.length - 1]));
    return `${from} → ${to}`;
  }

  function tripTags(t) {
    let s = "";
    if (t.staff) s += `<span class="tag tag-staff">Staff bus</span>`;
    if (t.deck === "double") s += `<span class="tag tag-staff">Double decker</span>`;
    if (t.note) s += `<span class="tag tag-note">${esc(t.note)}</span>`;
    return s;
  }

  /* ---------- upcoming departures ---------- */

  /** All departures from now onward over the next week, sorted. */
  function upcoming({ dir = "all", busId = null } = {}) {
    const now = dhakaNow();
    const out = [];
    for (let offset = 0; offset < 8; offset++) {
      const day = (now.day + offset) % 7;
      const date = dhakaDate(offset);
      for (const bus of state.data.buses) {
        if (busId && bus.id !== busId) continue;
        for (const t of bus.trips) {
          if (dir !== "all" && t.dir !== dir) continue;
          if (!runsOn(t, day, date)) continue;
          const m = toMin(t.time);
          if (offset === 0 && m < now.min) continue;
          out.push({ bus, trip: t, offset, day, wait: offset * 1440 + m - now.min });
        }
      }
      if (out.length >= 60) break;
    }
    return out.sort((a, b) => a.wait - b.wait);
  }

  /* ---------- rendering ---------- */

  function renderClock() {
    const d = new Date();
    $("#clock-time").textContent = new Intl.DateTimeFormat("en-US", { timeZone: TZ, hour: "numeric", minute: "2-digit" }).format(d);
    $("#clock-day").textContent = new Intl.DateTimeFormat("en-US", { timeZone: TZ, weekday: "long", day: "numeric", month: "short" }).format(d);
  }

  function renderNext() {
    const list = upcoming({ dir: state.dir });
    const now = dhakaNow();
    const note = $("#service-note");
    const todayLeft = list.filter((x) => x.offset === 0).length;

    if (isOffDay(now.day, dhakaDate(0))) {
      note.hidden = false;
      note.textContent = (state.data.meta.holidays || []).includes(dhakaDate(0))
        ? "University holiday: only holiday trips run today."
        : `No regular service on ${DAY_NAMES[now.day]}. Showing holiday trips and the next service day.`;
    } else if (todayLeft === 0) {
      note.hidden = false;
      note.textContent = "No more buses today. Showing the next service day.";
    } else {
      note.hidden = true;
    }

    const items = list.slice(0, state.shown);
    $("#next-list").innerHTML = items.length
      ? items.map(({ bus, trip, offset, day, wait }) => `
        <li>
          <button class="next" data-bus="${esc(bus.id)}" type="button">
            <div>
              <div class="next-time">${fmt12(trip.time).replace(/ (AM|PM)/, "<small> $1</small>")}</div>
              <div class="next-day">${offset === 0 ? "Today" : offset === 1 ? "Tomorrow" : DAY_NAMES[day].slice(0, 3)}</div>
            </div>
            <div class="next-main">
              <div class="next-bus">${esc(bus.name)}<span class="bn">${esc(bus.nameBn)}</span>${dirTag(trip.dir)}${tripTags(trip)}</div>
              <div class="next-where">${tripWhere(bus, trip)}</div>
            </div>
            <div class="next-eta ${wait <= 15 ? "soon" : ""}">${offset === 0 ? eta(wait) : ""}</div>
          </button>
        </li>`).join("")
      : `<li class="empty">No trips found.</li>`;

    $("#more").hidden = list.length <= state.shown;
  }

  function renderGrid() {
    $("#bus-grid").innerHTML = state.data.buses.map((bus) => {
      const nx = upcoming({ busId: bus.id })[0];
      const nextTxt = nx
        ? `Next: ${fmt12(nx.trip.time)}${nx.offset ? ` (${DAY_NAMES[nx.day].slice(0, 3)})` : ""} · ${dirLabel(nx.trip.dir).toLowerCase()}`
        : "No upcoming trips";
      return `
        <button class="bus-card" data-bus="${esc(bus.id)}" type="button">
          <span class="bus-card-name">${esc(bus.name)}<span class="bn">${esc(bus.nameBn)}</span></span>
          <span class="bus-card-route">${esc(bus.route)}</span>
          <span class="bus-card-next">${nextTxt}</span>
        </button>`;
    }).join("");
  }

  /* ---------- search ---------- */

  function allPlaceNames() {
    const set = new Set();
    for (const p of Object.values(state.data.places)) {
      set.add(p.nameEn); if (p.nameBn) set.add(p.nameBn);
    }
    return [...set].sort((a, b) => a.localeCompare(b));
  }

  function searchBuses(query) {
    const q = norm(query);
    if (!q) return [];
    const results = [];
    for (const bus of state.data.buses) {
      const candidates = [...new Set([
        ...bus.stops.up, ...bus.stops.down,
        ...bus.trips.flatMap((t) => [t.from, t.to].filter(Boolean)),
      ])];
      const hit = candidates.find((s) => namesFor(s).some((n) => norm(n).includes(q)));
      if (hit) results.push({ bus, stop: hit });
    }
    return results;
  }

  function renderSearch(query, heading = "") {
    const box = $("#search-results");
    if (!norm(query)) { box.hidden = true; box.innerHTML = ""; return; }
    const results = searchBuses(query);
    box.hidden = false;
    if (!results.length) {
      box.innerHTML = `${heading}<p class="empty">No bus found for “${esc(query)}”. Try another spelling, in English or বাংলা.</p>`;
      return;
    }
    box.innerHTML = heading + results.map(({ bus, stop }) => {
      const nextVia = (dir) => upcoming({ busId: bus.id, dir }).find((x) => passes(bus, x.trip, stop));
      const down = nextVia("down");
      const up = nextVia("up");
      const when = (x) => {
        if (!x) return "—";
        const arr = arrival(bus, x.trip, stop);
        return `<strong>${fmt12(x.trip.time)}</strong>${x.offset === 0 ? ` (${eta(x.wait)})` : ` (${DAY_NAMES[x.day].slice(0, 3)})`}`
          + (arr ? ` · at ${esc(placeName(stop))} ${arr}` : "");
      };
      return `
        <div class="result">
          <div class="result-top">
            <button class="result-name" data-bus="${esc(bus.id)}" data-stop="${esc(stop)}" type="button">${esc(bus.name)} · ${esc(bus.nameBn)}</button>
            <span class="result-stop">stops at ${stopLabel(stop)}${place(stop)?.lat != null ? ` · <a href="${mapUrl(stop)}" target="_blank" rel="noopener">map</a>` : ""}</span>
          </div>
          <div class="result-legs">
            <span>Leave campus: ${when(down)}</span>
            <span>To campus: ${when(up)}</span>
          </div>
        </div>`;
    }).join("");
  }

  function distanceKm(a, b) {
    const R = 6371, rad = Math.PI / 180;
    const dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }

  function nearestStop() {
    const btn = $("#near-me");
    if (!navigator.geolocation) { alert("Your browser can't share location."); return; }
    btn.disabled = true; btn.textContent = "Locating…";
    navigator.geolocation.getCurrentPosition((pos) => {
      btn.disabled = false; btn.textContent = "Nearest stop";
      const me = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      const best = Object.values(state.data.places)
        .filter((p) => p.lat != null)
        .map((p) => ({ p, d: distanceKm(me, p) }))
        .sort((a, b) => a.d - b.d)[0];
      if (!best) return;
      const dist = best.d < 1 ? `${Math.round(best.d * 1000)} m` : `${best.d.toFixed(1)} km`;
      $("#search").value = best.p.nameEn;
      renderSearch(best.p.nameEn, `<p class="muted">Nearest mapped stop: <strong>${esc(best.p.nameEn)}</strong> (${dist} away)</p>`);
    }, (err) => {
      btn.disabled = false; btn.textContent = "Nearest stop";
      alert(`Couldn't get your location: ${err.message}`);
    }, { enableHighAccuracy: true, timeout: 10000 });
  }

  /* ---------- bus detail dialog ---------- */

  let map = null;

  function openBus(busId, highlight = null, dir = null) {
    const bus = state.data.buses.find((b) => b.id === busId);
    if (!bus) return;
    const hl = highlight ? norm(highlight) : null;
    const isHit = (id) => !!highlight && (id === highlight || namesFor(id).some((n) => norm(n).includes(hl)));
    const now = dhakaNow();
    const today = dhakaDate(0);
    const nextAny = upcoming({ busId });
    const activeDir = dir || (nextAny[0]?.trip.dir ?? "up");

    $("#dlg-title").innerHTML = `${esc(bus.name)} <span class="muted" style="font-weight:400">${esc(bus.nameBn)}</span>`;
    $("#dlg-route").textContent = `${bus.route}${bus.lastUpdated ? ` · schedule updated ${bus.lastUpdated}` : ""}`;

    const timetable = (d) => {
      const trips = bus.trips.filter((t) => t.dir === d);
      const firstNext = trips.find((t) => runsOn(t, now.day, today) && toMin(t.time) >= now.min);
      return trips.map((t) => {
        const runsToday = runsOn(t, now.day, today);
        const past = !runsToday || toMin(t.time) < now.min;
        const cls = t === firstNext ? "next" : past ? "past" : "";
        const extra = [
          t.from && d === "up" ? placeName(t.from) : null,
          t.to ? `→ ${placeName(t.to)}` : null,
          t.staff ? "staff" : null,
          t.service === "holiday" ? "holiday only" : t.service === "both" ? "also on holidays" : null,
          t.note,
        ].filter(Boolean).join(" · ");
        return `<span class="tt ${cls}" title="${esc(extra)}">${fmt12(t.time)}${extra ? `<small>${esc(extra)}</small>` : ""}</span>`;
      }).join("") || `<span class="muted">No trips listed.</span>`;
    };

    const stopsList = (d) => bus.stops[d].map((s) => {
      const p = place(s);
      return `<li class="${isHit(s) ? "hit" : ""}">
        <span class="stop-name">${stopLabel(s)}${p?.hintEn ? `<small class="hint">${esc(p.hintEn)}</small>` : ""}${offsetLabel(bus, d, s) ? `<small class="hint">${offsetLabel(bus, d, s)} from ${esc(placeName(bus.stops[d][0]))}</small>` : ""}</span>
        <a class="map-link" href="${mapUrl(s)}" target="_blank" rel="noopener">${p && p.lat != null ? `<span class="pin">●</span> GPS` : "Search map"}</a>
      </li>`;
    }).join("");

    const hasGps = [...bus.stops.up, ...bus.stops.down].some((s) => place(s)?.lat != null);

    $("#dlg-body").innerHTML = `
      ${bus.notes ? `<div class="note-box">${esc(bus.notes)}</div>` : ""}
      <div>
        <div class="seg dir-tabs" role="tablist" aria-label="Direction">
          <button role="tab" data-d="up" aria-selected="${activeDir === "up"}">To campus</button>
          <button role="tab" data-d="down" aria-selected="${activeDir === "down"}">From campus</button>
        </div>
        <h3>Timetable</h3>
        <div class="timetable" style="margin-top:8px">${timetable(activeDir)}</div>
      </div>
      ${hasGps ? `<div id="bus-map" class="map" role="img" aria-label="Map of stops"></div>` : ""}
      <div>
        <h3>Stops (${dirLabel(activeDir).toLowerCase()})</h3>
        <ol class="stops" style="margin-top:8px">${stopsList(activeDir)}</ol>
        ${bus.stopsNote ? `<p class="note-box soft" style="margin-top:10px">${esc(bus.stopsNote)}</p>` : ""}
      </div>`;

    $("#dlg-body").querySelectorAll(".dir-tabs button").forEach((b) =>
      b.addEventListener("click", () => openBus(busId, highlight, b.dataset.d)));

    const dlg = $("#bus-dialog");
    if (!dlg.open) dlg.showModal();

    if (map) { map.remove(); map = null; }
    if (hasGps && window.L) {
      const pts = bus.stops[activeDir].map((s) => ({ s, p: place(s) })).filter((x) => x.p?.lat != null);
      map = L.map("bus-map", { scrollWheelZoom: false });
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19, attribution: "&copy; OpenStreetMap contributors",
      }).addTo(map);
      const latlngs = pts.map(({ p }) => [p.lat, p.lng]);
      L.polyline(latlngs, { color: "#c8102e", weight: 3, opacity: 0.6, dashArray: "6 6" }).addTo(map);
      pts.forEach(({ s, p }) => {
        const hit = isHit(s);
        L.circleMarker([p.lat, p.lng], {
          radius: hit ? 9 : 6, color: "#c8102e", weight: 2, fillColor: hit ? "#c8102e" : "#fff", fillOpacity: 1,
        }).addTo(map).bindPopup(`<strong>${esc(p.nameEn)}</strong><br>${esc(p.nameBn || "")}<br><a href="${mapUrl(s)}" target="_blank" rel="noopener">Open in Google Maps</a>`);
      });
      const m = map;
      requestAnimationFrame(() => { m.invalidateSize(); m.fitBounds(latlngs, { padding: [24, 24] }); });
    }
  }

  /* ---------- wiring ---------- */

  function bind() {
    document.querySelectorAll(".section-head .seg button").forEach((b) => {
      b.addEventListener("click", () => {
        document.querySelectorAll(".section-head .seg button").forEach((x) => x.setAttribute("aria-selected", x === b));
        state.dir = b.dataset.dir;
        state.shown = PAGE;
        renderNext();
      });
    });

    $("#more").addEventListener("click", () => { state.shown += PAGE; renderNext(); });

    document.addEventListener("click", (e) => {
      const el = e.target.closest("[data-bus]");
      if (el) openBus(el.dataset.bus, el.dataset.stop || $("#search").value || null);
    });

    $("#search").addEventListener("input", (e) => renderSearch(e.target.value));
    $("#near-me").addEventListener("click", nearestStop);
    // Nothing to measure against until some stop has a pin
    $("#near-me").hidden = !Object.values(state.data.places).some((p) => p.lat != null);

    const dlg = $("#bus-dialog");
    $("#dlg-close").addEventListener("click", () => dlg.close());
    dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener("close", () => { if (map) { map.remove(); map = null; } });
  }

  function tick() {
    renderClock();
    renderNext();
    renderGrid();
    if ($("#search").value) renderSearch($("#search").value);
  }

  async function init() {
    try {
      const res = await fetch("data/buses.json", { cache: "no-cache" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      state.data = await res.json();
    } catch (err) {
      $("#next-list").innerHTML = `<li class="empty">Couldn't load bus data (${esc(err.message)}). Open this site through a web server, not by double-clicking the file.</li>`;
      return;
    }


    $("#place-list").innerHTML = allPlaceNames().map((n) => `<option value="${esc(n)}"></option>`).join("");
    const m = state.data.meta;
    $("#source-note").textContent = `${m.source} Transport office: ${m.contact}.`;

    bind();
    tick();
    setInterval(tick, 30 * 1000);
  }

  init();
})();
