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
    placeIndex: new Map(), // normalized name -> place
  };

  const $ = (sel) => document.querySelector(sel);

  /* ---------- helpers ---------- */

  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const norm = (s) => String(s ?? "")
    .toLowerCase()
    .normalize("NFC")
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

  const isServiceDay = (d) => state.data.meta.serviceDays.includes(d);

  function findPlace(name) {
    return state.placeIndex.get(norm(name)) || null;
  }

  function stopLabel(name) {
    const p = findPlace(name);
    if (!p) return esc(name);
    const other = norm(name) === norm(p.name) ? p.nameBn : p.name;
    return `${esc(name)}${other && norm(other) !== norm(name) ? `<span class="bn">${esc(other)}</span>` : ""}`;
  }

  function mapUrl(name) {
    const p = findPlace(name);
    const q = p && p.lat != null ? `${p.lat},${p.lng}` : `${name}, Dhaka`;
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
  }

  const dirLabel = (dir) => state.data.meta.directions[dir];
  const dirTag = (dir) => `<span class="tag tag-${dir}">${dir === "up" ? "To campus" : "From campus"}</span>`;

  function tripWhere(bus, t) {
    if (t.dir === "up") return `From ${t.from ? esc(t.from) : bus.stops.up[0] ? esc(bus.stops.up[0]) : "route start"} → Campus`;
    const from = t.from ? esc(t.from) : "Campus";
    const to = t.to ? esc(t.to) : esc(bus.stops.down[bus.stops.down.length - 1] || bus.route);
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
      if (!isServiceDay(day)) continue;
      for (const bus of state.data.buses) {
        if (busId && bus.id !== busId) continue;
        for (const t of bus.trips) {
          if (dir !== "all" && t.dir !== dir) continue;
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

    if (!isServiceDay(now.day)) {
      note.hidden = false;
      note.textContent = `No regular service on ${DAY_NAMES[now.day]}. Showing the next service day.`;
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
      set.add(p.name); if (p.nameBn) set.add(p.nameBn);
    }
    for (const bus of state.data.buses) {
      for (const s of [...bus.stops.up, ...bus.stops.down]) set.add(s);
      for (const t of bus.trips) { if (t.from) set.add(t.from); if (t.to) set.add(t.to); }
    }
    return [...set].sort((a, b) => a.localeCompare(b));
  }

  /** Every name a stop is known by (its own text plus place aliases). */
  function namesFor(stop) {
    const p = findPlace(stop);
    return p ? [stop, p.name, p.nameBn, ...(p.aliases || [])] : [stop];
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
      const down = upcoming({ busId: bus.id, dir: "down" })[0];
      const up = upcoming({ busId: bus.id, dir: "up" })[0];
      const when = (x) => x ? `<strong>${fmt12(x.trip.time)}</strong>${x.offset === 0 ? ` (${eta(x.wait)})` : ` (${DAY_NAMES[x.day].slice(0, 3)})`}` : "—";
      return `
        <div class="result">
          <div class="result-top">
            <button class="result-name" data-bus="${esc(bus.id)}" data-stop="${esc(stop)}" type="button">${esc(bus.name)} · ${esc(bus.nameBn)}</button>
            <span class="result-stop">stops at ${stopLabel(stop)} · <a href="${mapUrl(stop)}" target="_blank" rel="noopener">map</a></span>
          </div>
          <div class="result-legs">
            <span>Leave campus: ${when(down)}</span>
            <span>Back to campus: ${when(up)}</span>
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
      $("#search").value = best.p.name;
      renderSearch(best.p.name, `<p class="muted">Nearest mapped stop: <strong>${esc(best.p.name)}</strong> (${dist} away)</p>`);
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
    const now = dhakaNow();
    const nextAny = upcoming({ busId });
    const activeDir = dir || (nextAny[0]?.trip.dir ?? "up");

    $("#dlg-title").innerHTML = `${esc(bus.name)} <span class="muted" style="font-weight:400">${esc(bus.nameBn)}</span>`;
    $("#dlg-route").textContent = `${bus.route}${bus.lastUpdated ? ` · schedule updated ${bus.lastUpdated}` : ""}`;

    const timetable = (d) => {
      const trips = bus.trips.filter((t) => t.dir === d);
      const firstNext = isServiceDay(now.day) ? trips.find((t) => toMin(t.time) >= now.min) : null;
      return trips.map((t) => {
        const past = isServiceDay(now.day) && toMin(t.time) < now.min;
        const cls = t === firstNext ? "next" : past ? "past" : "";
        const extra = [t.from && d === "up" ? t.from : null, t.to ? `→ ${t.to}` : null, t.staff ? "staff" : null, t.note].filter(Boolean).join(" · ");
        return `<span class="tt ${cls}" title="${esc(extra)}">${fmt12(t.time)}${extra ? `<small>${esc(extra)}</small>` : ""}</span>`;
      }).join("") || `<span class="muted">No trips listed.</span>`;
    };

    const stopsList = (d) => bus.stops[d].map((s) => {
      const p = findPlace(s);
      const hit = hl && namesFor(s).some((n) => norm(n).includes(hl));
      return `<li class="${hit ? "hit" : ""}">
        <span class="stop-name">${stopLabel(s)}</span>
        <a class="map-link" href="${mapUrl(s)}" target="_blank" rel="noopener">${p && p.lat != null ? `<span class="pin">●</span> GPS` : "Search map"}</a>
      </li>`;
    }).join("");

    const hasGps = [...bus.stops.up, ...bus.stops.down].some((s) => findPlace(s)?.lat != null);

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
      const pts = bus.stops[activeDir].map((s) => ({ s, p: findPlace(s) })).filter((x) => x.p?.lat != null);
      map = L.map("bus-map", { scrollWheelZoom: false });
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19, attribution: "&copy; OpenStreetMap contributors",
      }).addTo(map);
      const latlngs = pts.map(({ p }) => [p.lat, p.lng]);
      L.polyline(latlngs, { color: "#c8102e", weight: 3, opacity: 0.6, dashArray: "6 6" }).addTo(map);
      pts.forEach(({ s, p }) => {
        const hit = hl && namesFor(s).some((n) => norm(n).includes(hl));
        L.circleMarker([p.lat, p.lng], {
          radius: hit ? 9 : 6, color: "#c8102e", weight: 2, fillColor: hit ? "#c8102e" : "#fff", fillOpacity: 1,
        }).addTo(map).bindPopup(`<strong>${esc(p.name)}</strong><br>${esc(p.nameBn || "")}<br><a href="${mapUrl(s)}" target="_blank" rel="noopener">Open in Google Maps</a>`);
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

    for (const p of Object.values(state.data.places)) {
      for (const n of [p.name, p.nameBn, ...(p.aliases || [])]) if (n) state.placeIndex.set(norm(n), p);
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
