/* Lal Bus: "help fix a stop" page.
   Students pick a bus, direction and stop, drop a pin on the map, optionally give travel minutes
   and a message, and the answers are sent to a Google Form (responses land in its Google Sheet).

   Setup: meta.contribFormUrl in data/buses.json is the form's pre-filled link, made with these
   dummy answers so the page can find each question's entry id:
     BUS  DIR  STOP_ID  STOP_NAME  LOCATION  MINUTES  MESSAGE
   Until it is set, the page shows a "not open yet" note and can't submit. */
(() => {
  "use strict";

  const FIELDS = ["BUS", "DIR", "STOP_ID", "STOP_NAME", "LOCATION", "MINUTES", "MESSAGE"];
  const NEW = "__new";
  const DHAKA = [23.7461, 90.3742];
  const BD = { lat: [20, 27], lng: [88, 93] };

  const STR = {
    bn: {
      brand: "লাল বাস",
      pageTitle: "স্টপ ঠিক করুন · লাল বাস",
      back: "সময়সূচিতে ফিরুন",
      madeBy: "তৈরি করেছেন",
      unofficial: "একজন শিক্ষার্থীর তৈরি অনানুষ্ঠানিক সাইট। ঢাবি বা বিআরটিসির সাথে যুক্ত নয়",
      loadErr: "পাতাটি লোড হয়নি। ইন্টারনেট সংযোগ দেখে আবার খুলুন",
      title: "স্টপের সঠিক জায়গা জানান",
      lede: "কোন বাস কোথায় থামে, ম্যাপে পিন দিয়ে দেখিয়ে দিন। সময় বা রুট বদলে থাকলে সেটাও লিখুন। যাচাই করে সাইটে যোগ করা হবে",
      closed: "জমা নেওয়া এখনও শুরু হয়নি। শিগগিরই চালু হবে",
      bus: "বাস",
      direction: "দিক",
      fromCampus: "ক্যাম্পাস থেকে",
      toCampus: "ক্যাম্পাসে",
      stop: "স্টপ",
      newStopOpt: "+ তালিকায় নেই এমন স্টপ",
      newName: "স্টপের নাম",
      after: "কোন স্টপের পরে আসে",
      first: "সবার আগে (প্রথম স্টপ)",
      location: "ম্যাপে স্টপের জায়গা",
      useGps: "আমি এখন এখানে",
      tapMap: "ম্যাপে বাস যেখানে থামে সেখানে ট্যাপ করুন। পিন টেনে সরানো যায়",
      currentPin: "লাল পিনটা এখনকার জায়গা। ভুল হলে ঠিক জায়গায় ট্যাপ করুন",
      picked: (lat, lng) => `বেছে নেওয়া: ${lat}, ${lng}`,
      gpsPicked: (lat, lng, acc) => `আপনার লোকেশন: ${lat}, ${lng} (±${acc} মিটার)`,
      locating: "খোঁজা হচ্ছে…",
      noGeo: "এই ব্রাউজারে লোকেশন পাওয়া যায় না",
      geoErr: (m) => `লোকেশন পাওয়া যায়নি: ${m}`,
      minutesFrom: (x) => `${x} থেকে কত মিনিট লাগে`,
      minutesFromStart: "প্রথম স্টপ থেকে কত মিনিট লাগে",
      atLeast: "কমপক্ষে",
      atMost: "সর্বোচ্চ",
      minutes: "মিনিট",
      minutesHelp: "জানা না থাকলে ফাঁকা রাখুন",
      message: "আর কিছু বলার আছে? (ঐচ্ছিক)",
      messageHint: "যেমন: রাস্তার কাজের জন্য বাস এখন অন্য পথে যায়, বা স্টপটা পেট্রল পাম্পের সামনে",
      submit: "জমা দিন",
      sending: "পাঠানো হচ্ছে…",
      reviewed: "আপনার নাম বা ইমেইল নেওয়া হয় না",
      needSomething: "ম্যাপে পিন দিন, অথবা সময় বা মেসেজ লিখুন",
      needName: "নতুন স্টপের নাম লিখুন",
      badMinutes: "কমপক্ষে সময় সর্বোচ্চ সময়ের চেয়ে বেশি হতে পারে না",
      outside: "পিনটা বাংলাদেশের বাইরে পড়েছে",
      offline: "ইন্টারনেট নেই। সংযোগ পেলে আবার জমা দিন",
      failed: "পাঠানো যায়নি। একটু পরে আবার চেষ্টা করুন",
      thanksTitle: "ধন্যবাদ",
      thanksText: "আপনার তথ্য পাওয়া গেছে। কয়েকজনের তথ্য মিললে স্টপটা সাইটে যোগ হবে",
      nextStop: "পরের স্টপ জানান",
    },
    en: {
      brand: "Lal Bus",
      pageTitle: "Fix a stop · Lal Bus",
      back: "Back to the timetable",
      madeBy: "Made by",
      unofficial: "An unofficial site made by a student. Not affiliated with DU or BRTC",
      loadErr: "This page couldn't load. Check your internet connection and open it again",
      title: "Show us where a stop is",
      lede: "Drop a pin where a bus stops. If the timing or the route has changed, tell us that too. Everything is checked before it goes on the site",
      closed: "Submissions aren't open yet. Check back soon",
      bus: "Bus",
      direction: "Direction",
      fromCampus: "From campus",
      toCampus: "To campus",
      stop: "Stop",
      newStopOpt: "+ A stop that isn't listed",
      newName: "Stop name",
      after: "Comes after",
      first: "Before all others (first stop)",
      location: "Where the stop is",
      useGps: "I'm here now",
      tapMap: "Tap the map where the bus stops. You can drag the pin",
      currentPin: "The red pin is where we have it now. If it's wrong, tap the right spot",
      picked: (lat, lng) => `Picked: ${lat}, ${lng}`,
      gpsPicked: (lat, lng, acc) => `Your location: ${lat}, ${lng} (±${acc} m)`,
      locating: "Locating…",
      noGeo: "This browser can't share your location",
      geoErr: (m) => `Couldn't get your location: ${m}`,
      minutesFrom: (x) => `Minutes from ${x}`,
      minutesFromStart: "Minutes from the first stop",
      atLeast: "At least",
      atMost: "At most",
      minutes: "min",
      minutesHelp: "Leave blank if you're not sure",
      message: "Anything else? (optional)",
      messageHint: "e.g. the bus takes a different road now because of construction, or the stop is in front of the petrol pump",
      submit: "Submit",
      sending: "Sending…",
      reviewed: "We don't collect your name or email",
      needSomething: "Drop a pin, or fill in the minutes or a message",
      needName: "Give the new stop a name",
      badMinutes: "\"At least\" can't be more than \"at most\"",
      outside: "That pin is outside Bangladesh",
      offline: "You're offline. Submit again once you're connected",
      failed: "Couldn't send. Try again in a bit",
      thanksTitle: "Thank you",
      thanksText: "We got it. Once a few people agree on a stop, it goes on the site",
      nextStop: "Do the next stop",
    },
  };

  const BN_DIGITS = "০১২৩৪৫৬৭৮৯";
  const $ = (s) => document.querySelector(s);
  const state = {
    data: null,
    form: null, // { action, entries: {BUS: "entry.123", ...} }
    lang: localStorage.getItem("lang") === "en" ? "en" : "bn",
    dir: "down",
    pick: null, // { lat, lng, acc? }
  };
  const digits = (s) => (state.lang === "bn" ? String(s).replace(/[0-9]/g, (d) => BN_DIGITS[d]) : String(s));
  const t = (key, ...args) => {
    const v = STR[state.lang][key];
    return digits(typeof v === "function" ? v(...args) : v ?? key);
  };
  const place = (id) => state.data.places[id];
  const placeName = (id) => {
    const p = place(id);
    if (!p) return id;
    return (state.lang === "bn" ? p.nameBn || p.nameEn : p.nameEn || p.nameBn) || id;
  };
  const busName = (b) => (state.lang === "bn" ? b.nameBn || b.name : b.name);
  const bus = () => state.data.buses.find((b) => b.id === $("#f-bus").value);
  const opt = (value, label, selected = false) => {
    const o = document.createElement("option");
    o.value = value; o.textContent = label; o.selected = selected;
    return o;
  };

  /** Read the entry id of each question from the pre-filled link. */
  function parseForm(url) {
    if (!url) return null;
    try {
      const u = new URL(url);
      const entries = {};
      for (const [k, v] of u.searchParams) if (FIELDS.includes(v)) entries[v] = k;
      if (!entries.BUS || !entries.LOCATION) return null;
      return { action: u.origin + u.pathname.replace(/\/viewform$/, "/formResponse"), entries };
    } catch { return null; }
  }

  /* ---------- map ---------- */

  let map = null, routeLayer = null, current = null, marker = null;

  function initMap() {
    if (!window.L) return;
    map = L.map("f-map", { tap: true }).setView(DHAKA, 12);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);
    routeLayer = L.layerGroup().addTo(map);
    map.on("click", (e) => setPick({ lat: e.latlng.lat, lng: e.latlng.lng }));
  }

  function setPick(pt, fly = false) {
    state.pick = pt;
    if (!map) return;
    if (marker) marker.setLatLng(pt);
    else {
      marker = L.marker(pt, { draggable: true }).addTo(map);
      marker.on("dragend", () => { const ll = marker.getLatLng(); setPick({ lat: ll.lat, lng: ll.lng }); });
    }
    if (fly) map.setView(pt, Math.max(map.getZoom(), 17));
    const lat = pt.lat.toFixed(5), lng = pt.lng.toFixed(5);
    $("#f-loc").textContent = pt.acc != null ? t("gpsPicked", lat, lng, Math.round(pt.acc)) : t("picked", lat, lng);
  }

  function clearPick() {
    state.pick = null;
    if (marker) { marker.remove(); marker = null; }
  }

  /** Draw the route's mapped stops and the selected stop's current pin; fit the view. */
  function drawRoute() {
    if (!map) return;
    routeLayer.clearLayers();
    current = null;
    const b = bus(), stopId = $("#f-stop").value;
    const pins = b.stops[state.dir].filter((id) => place(id)?.lat != null);
    for (const id of pins) {
      const p = place(id);
      const sel = id === stopId;
      L.circleMarker([p.lat, p.lng], {
        radius: sel ? 8 : 5, color: "#c8102e", weight: 2, fillColor: sel ? "#c8102e" : "#fff", fillOpacity: 1,
      }).addTo(routeLayer).bindTooltip(placeName(id));
      if (sel) current = p;
    }
    requestAnimationFrame(() => {
      map.invalidateSize();
      if (current) map.setView([current.lat, current.lng], 17);
      else if (pins.length > 1) map.fitBounds(pins.map((id) => [place(id).lat, place(id).lng]), { padding: [24, 24] });
      else map.setView(DHAKA, 12);
    });
    if (!state.pick) $("#f-loc").textContent = t(current ? "currentPin" : "tapMap");
  }

  /* ---------- form ---------- */

  function fillBuses(selected) {
    const sel = $("#f-bus");
    sel.replaceChildren(...state.data.buses.map((b) => opt(b.id, `${busName(b)} · ${state.lang === "bn" ? b.routeBn || b.route : b.route}`, b.id === selected)));
  }

  function fillStops(selected) {
    const b = bus();
    const seq = b.stops[state.dir];
    $("#f-stop").replaceChildren(
      ...seq.map((id, i) => opt(id, `${digits(i + 1)}. ${placeName(id)}`, id === selected)),
      opt(NEW, t("newStopOpt"), selected === NEW),
    );
    $("#f-after").replaceChildren(opt("", t("first")), ...seq.map((id) => opt(id, placeName(id))));
    if (seq.length) $("#f-after").value = seq[seq.length - 1];
    onStopChange();
  }

  function onStopChange() {
    const isNew = $("#f-stop").value === NEW;
    $("#new-stop").hidden = !isNew;
    const first = bus().stops[state.dir][0];
    $("#minutes-label").textContent = first ? t("minutesFrom", placeName(first)) : t("minutesFromStart");
    clearPick();
    drawRoute();
  }

  function applyText() {
    document.documentElement.lang = state.lang;
    document.title = t("pageTitle");
    document.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
    document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => { el.placeholder = t(el.dataset.i18nPlaceholder); });
    document.querySelectorAll("[data-i18n-label]").forEach((el) => el.setAttribute("aria-label", t(el.dataset.i18nLabel)));
    document.querySelectorAll(".lang button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lang === state.lang)));
    if (!state.data) return;
    const keepBus = $("#f-bus").value, keepStop = $("#f-stop").value, keepPick = state.pick;
    fillBuses(keepBus);
    fillStops(keepStop);
    if (keepPick) setPick(keepPick);
  }

  function setDir(dir) {
    state.dir = dir;
    document.querySelectorAll("#f-dir button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.d === dir)));
    fillStops();
  }

  function useGps() {
    const btn = $("#f-gps"), label = btn.querySelector("span");
    if (!navigator.geolocation) { showError(t("noGeo")); return; }
    btn.disabled = true; label.textContent = t("locating");
    const done = () => { btn.disabled = false; label.textContent = t("useGps"); };
    navigator.geolocation.getCurrentPosition((pos) => {
      done();
      setPick({ lat: pos.coords.latitude, lng: pos.coords.longitude, acc: pos.coords.accuracy }, true);
    }, (err) => { done(); showError(t("geoErr", err.message)); }, { enableHighAccuracy: true, timeout: 15000 });
  }

  function showError(msg) {
    const el = $("#f-error");
    el.textContent = msg || "";
    el.hidden = !msg;
  }

  /** Collect and check the answers. Returns { values } or { error }. */
  function collect() {
    const b = bus(), stopId = $("#f-stop").value, isNew = stopId === NEW;
    const name = $("#f-name").value.trim();
    const min = $("#f-min").value.trim(), max = $("#f-max").value.trim();
    const msg = $("#f-msg").value.trim();
    if (isNew && !name) return { error: t("needName") };
    if (min && max && Number(min) > Number(max)) return { error: t("badMinutes") };
    if (!state.pick && !min && !max && !msg) return { error: t("needSomething") };
    const p = state.pick;
    if (p && !(p.lat >= BD.lat[0] && p.lat <= BD.lat[1] && p.lng >= BD.lng[0] && p.lng <= BD.lng[1])) return { error: t("outside") };
    const after = $("#f-after").value;
    return {
      values: {
        BUS: b.id,
        DIR: state.dir,
        STOP_ID: isNew ? `new after ${after || "start"}` : stopId,
        STOP_NAME: isNew ? name : `${place(stopId)?.nameEn || ""} / ${place(stopId)?.nameBn || ""}`,
        LOCATION: p ? `${p.lat.toFixed(6)}, ${p.lng.toFixed(6)}${p.acc != null ? ` (gps ±${Math.round(p.acc)} m)` : ""}` : "",
        MINUTES: min || max ? `${min || max}-${max || min}` : "",
        MESSAGE: msg,
      },
    };
  }

  async function submit(e) {
    e.preventDefault();
    showError("");
    const { values, error } = collect();
    if (error) { showError(error); return; }
    if ($("#f-website").value) { showThanks(); return; } // honeypot

    const body = new URLSearchParams();
    for (const [k, v] of Object.entries(values)) if (state.form.entries[k]) body.append(state.form.entries[k], v);
    const btn = $("#f-submit");
    btn.disabled = true; btn.textContent = t("sending");
    try {
      // Google Forms doesn't allow reading the reply from another site; a network error is the only failure we can see
      await fetch(state.form.action, { method: "POST", mode: "no-cors", body });
      showThanks();
    } catch {
      showError(navigator.onLine ? t("failed") : t("offline"));
    } finally {
      btn.disabled = false; btn.textContent = t("submit");
    }
  }

  function showThanks() {
    $("#contrib-form").hidden = true;
    $("#thanks").hidden = false;
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /** Same bus and direction, move on to the next stop in the list. */
  function again() {
    const sel = $("#f-stop");
    const next = sel.value === NEW ? NEW : sel.options[Math.min(sel.selectedIndex + 1, sel.options.length - 1)].value;
    for (const id of ["#f-name", "#f-min", "#f-max", "#f-msg"]) $(id).value = "";
    $("#thanks").hidden = true;
    $("#contrib-form").hidden = false;
    sel.value = next;
    onStopChange();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function bind() {
    document.querySelectorAll(".lang button").forEach((b) => b.addEventListener("click", () => {
      state.lang = b.dataset.lang;
      localStorage.setItem("lang", state.lang);
      applyText();
    }));
    document.querySelectorAll("#f-dir button").forEach((b) => b.addEventListener("click", () => setDir(b.dataset.d)));
    $("#f-bus").addEventListener("change", () => fillStops());
    $("#f-stop").addEventListener("change", onStopChange);
    $("#f-gps").addEventListener("click", useGps);
    $("#contrib-form").addEventListener("submit", submit);
    $("#again").addEventListener("click", again);
  }

  async function init() {
    applyText();
    bind();
    const res = await fetch("data/buses.json", { cache: "no-cache" });
    state.data = await res.json();
    state.form = parseForm(state.data.meta.contribFormUrl);
    $("#closed").hidden = !!state.form;
    $("#f-submit").disabled = !state.form;

    // deep link from a stop in the timetable: ?bus=srabon&dir=down&stop=basabo
    const q = new URLSearchParams(location.search);
    const qBus = state.data.buses.find((b) => b.id === q.get("bus")) || state.data.buses[0];
    if (q.get("dir") === "up" || q.get("dir") === "down") state.dir = q.get("dir");
    document.querySelectorAll("#f-dir button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.d === state.dir)));
    initMap();
    fillBuses(qBus.id);
    fillStops(qBus.stops[state.dir].includes(q.get("stop")) ? q.get("stop") : undefined);
  }

  init().catch((err) => { console.error(err); showError(t("loadErr")); });

  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
})();
