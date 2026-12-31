/* Lal Bus: University of Dhaka bus finder.
   All data comes from data/buses.json. Times are Dhaka local time. */
(() => {
  "use strict";

  const TZ = "Asia/Dhaka";
  const PAGE = 12;
  const BN_DIGITS = "০১২৩৪৫৬৭৮৯";

  /* ---------- strings ---------- */

  const STR = {
    bn: {
      brand: "লাল বাস",
      title: "লাল বাস · ঢাবি বাস",
      finderTitle: "কোথায় যাবেন?",
      finderLede: "জায়গার নাম লিখুন। কোন বাস সেখানে থামে আর পরেরটা কখন ছাড়ে, দেখাবে",
      searchPlaceholder: "যেমন: বাসাবো, মিরপুর ১০, Gulshan",
      searchLabel: "গন্তব্য",
      toCampusHere: "এখান থেকে ক্যাম্পাসে",
      pickOnMap: "ম্যাপে বেছে নিন",
      pickTitle: "ম্যাপে গন্তব্য বেছে নিন",
      pickHint: "যেখানে যাবেন, ম্যাপে সেখানে ট্যাপ করুন। লাল বিন্দুগুলো ম্যাপ করা স্টপ",
      mapOffline: "ম্যাপ দেখাতে ইন্টারনেট লাগবে",
      nearHead: "আপনার কাছের স্টপ থেকে ক্যাম্পাসের বাস",
      destHead: "ক্যাম্পাস থেকে এই জায়গার কাছে যায় যে বাস",
      walk: (x, d) => `${x} · ${d} দূরে`,
      leaves: (x, tm) => `${x} থেকে ছাড়ে ${tm}`,
      farOnly: (d) => `দেড় কিলোমিটারের মধ্যে কোনো ম্যাপ করা স্টপ নেই। সবচেয়ে কাছেরটা ${d} দূরে`,
      noNearby: (b) => `এখনও কোনো স্টপের লোকেশন নেই। লোকেশন আছে শুধু: ${b || "—"}`,
      locating: "খুঁজছি…",
      nextBuses: "পরের বাস",
      all: "সব",
      toCampus: "ক্যাম্পাসে",
      fromCampus: "ক্যাম্পাস থেকে",
      showMore: "আরও দেখুন",
      allBuses: "সব বাস",
      close: "বন্ধ করুন",
      disclaimer: "বাসের সময় বদলাতে পারে। ম্যাপের পিন আর পৌঁছানোর সময় আনুমানিক",
      madeBy: "তৈরি করেছেন",
      report: "ভুল দেখলে মেসেঞ্জারে জানান",
      duOnly: "বিশেষ দ্রষ্টব্য: এই বাসগুলো শুধুমাত্র ঢাকা বিশ্ববিদ্যালয়ের শিক্ষার্থী ও স্টাফদের ব্যবহারের জন্য। আপনি ঢাবির না হলে অনুগ্রহ করে এই বাসে উঠবেন না",
      unofficial: "একজন শিক্ষার্থীর তৈরি অনানুষ্ঠানিক সাইট। ঢাবি বা বিআরটিসির সাথে যুক্ত নয়",
      source: (c) => `তথ্য: ঢাবি পরিবহন অফিসের রুট শিট। পরিবহন অফিস: ${c}`,
      today: "আজ",
      tomorrow: "আগামীকাল",
      days: ["রবিবার", "সোমবার", "মঙ্গলবার", "বুধবার", "বৃহস্পতিবার", "শুক্রবার", "শনিবার"],
      daysShort: ["রবি", "সোম", "মঙ্গল", "বুধ", "বৃহঃ", "শুক্র", "শনি"],
      months: ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"],
      now: "এখনই",
      inMin: (m) => `${m} মিনিট পরে`,
      inHour: (h, m) => (m ? `${h} ঘণ্টা ${m} মিনিট পরে` : `${h} ঘণ্টা পরে`),
      campus: "ক্যাম্পাস",
      stopsCount: (n) => `${n}টি স্টপ`,
      holidayToday: "আজ বিশ্ববিদ্যালয় ছুটি, নিয়মিত বাস চলবে না। পরের বাসের সময় দেখানো হচ্ছে",
      offDay: (d) => `${d} নিয়মিত বাস চলে না। পরের বাসের সময় দেখানো হচ্ছে`,
      noMoreToday: "আজ আর বাস নেই। পরের বাসের সময় দেখানো হচ্ছে",
      noTrips: "কোনো বাস পাওয়া যায়নি",
      noUpcoming: "সামনে কোনো বাস নেই",
      noResult: (q) => `“${q}” নামে কোনো স্টপ পাওয়া যায়নি। অন্য বানানে, বাংলায় বা ইংরেজিতে লিখে দেখুন`,
      stopsAt: (x) => `${x}-এ থামে`,
      leaveCampus: "ক্যাম্পাস থেকে",
      toCampusLeg: "ক্যাম্পাসে",
      atStop: (x, tm) => `${x}-এ ${tm}`,
      nearest: (x, d) => `কাছের স্টপ: ${x} (${d} দূরে)`,
      noGeo: "আপনার ব্রাউজার লোকেশন দিতে পারে না",
      geoErr: (m) => `লোকেশন পাওয়া যায়নি: ${m}`,
      geoDenied: "লোকেশনের অনুমতি দেওয়া হয়নি। ব্রাউজারের সেটিংসে অনুমতি দিয়ে আবার চেষ্টা করুন",
      geoTimeout: "লোকেশন পেতে বেশি সময় লাগছে। আবার চেষ্টা করুন",
      direction: "দিক",
      staff: "স্টাফ বাস · ছাত্রছাত্রী যেতে পারবে",
      double: "ডাবল ডেকার",
      holidayOnly: "শুধু ছুটির দিনে",
      alsoHoliday: "ছুটির দিনেও",
      timetable: "সময়সূচি",
      stops: "স্টপ",
      updated: (d) => `হালনাগাদ ${d}`,
      approxDate: "প্রায়",
      noTimetable: "কোনো সময় দেওয়া নেই",
      offset: (tm, x) => `${x} থেকে ${tm}`,
      minutes: (a, b) => (a === b ? `+${a} মিনিট` : `+${a}–${b} মিনিট`),
      approx: "আনুমানিক পিন",
      pinsNote: "“যাচাই করা পিন” লেখা না থাকলে ম্যাপের পিনটা আনুমানিক",
      verified: "যাচাই করা পিন",
      map: "ম্যাপ",
      findOnMap: "ম্যাপে খুঁজুন",
      wrongPin: "ভুল জায়গা?",
      addPin: "জায়গা জানান",
      fixStops: "কোনো স্টপের জায়গা বা সময় ভুল? জানান",
      openMaps: "গুগল ম্যাপে খুলুন",
      offline: (d) => `অফলাইন · ${d} তারিখে সেভ করা সময়সূচি দেখানো হচ্ছে`,
      loadErr: "বাসের সময়সূচি লোড হয়নি। ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন",
      retry: "আবার চেষ্টা করুন",
      km: (n) => `${n} কিমি`,
      m: (n) => `${n} মিটার`,
    },
    en: {
      brand: "Lal Bus",
      title: "Lal Bus · DU buses",
      finderTitle: "Where are you going?",
      finderLede: "Type a place to see which buses stop there and when the next one leaves",
      searchPlaceholder: "e.g. Basabo, Mirpur 10, গুলশান",
      searchLabel: "Destination",
      toCampusHere: "To campus from here",
      pickOnMap: "Pick on map",
      pickTitle: "Pick a destination on the map",
      pickHint: "Tap where you want to go. Red dots are mapped stops",
      mapOffline: "The map needs an internet connection",
      nearHead: "Buses to campus from stops near you",
      destHead: "Buses from campus that stop near here",
      walk: (x, d) => `${x} · ${d} away`,
      leaves: (x, tm) => `leaves ${x} ${tm}`,
      farOnly: (d) => `No mapped stop within 1.5 km. The closest is ${d} away`,
      noNearby: (b) => `No stop locations yet. Stops are mapped only for: ${b || "—"}`,
      locating: "Locating…",
      nextBuses: "Next buses",
      all: "All",
      toCampus: "To campus",
      fromCampus: "From campus",
      showMore: "Show more",
      allBuses: "All buses",
      close: "Close",
      disclaimer: "Bus times can change. Map pins and arrival times are estimates",
      madeBy: "Made by",
      report: "Report a mistake on Messenger",
      duOnly: "Please note: these buses are only for students and staff of the University of Dhaka. If you're not from DU, please don't board them",
      unofficial: "An unofficial site made by a student. Not affiliated with DU or BRTC",
      source: (c) => `Source: DU transport office route sheets. Transport office: ${c}`,
      today: "Today",
      tomorrow: "Tomorrow",
      days: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
      daysShort: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
      months: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
      now: "now",
      inMin: (m) => `in ${m} min`,
      inHour: (h, m) => (m ? `in ${h} h ${m} min` : `in ${h} h`),
      campus: "Campus",
      stopsCount: (n) => `${n} stops`,
      holidayToday: "University holiday today, so no regular buses. Showing the next ones",
      offDay: (d) => `No regular buses on ${d}. Showing the next ones`,
      noMoreToday: "No more buses today. Showing the next ones",
      noTrips: "No trips found",
      noUpcoming: "No upcoming trips",
      noResult: (q) => `No stop found for “${q}”. Try another spelling, in English or Bangla`,
      stopsAt: (x) => `stops at ${x}`,
      leaveCampus: "From campus",
      toCampusLeg: "To campus",
      atStop: (x, tm) => `at ${x} ${tm}`,
      nearest: (x, d) => `Nearest stop: ${x} (${d} away)`,
      noGeo: "Your browser can't share its location",
      geoErr: (m) => `Couldn't get your location: ${m}`,
      geoDenied: "Location permission was denied. Allow it in your browser settings and try again",
      geoTimeout: "Finding your location took too long. Try again",
      direction: "Direction",
      staff: "Staff bus · students OK",
      double: "Double decker",
      holidayOnly: "Holidays only",
      alsoHoliday: "Also on holidays",
      timetable: "Timetable",
      stops: "Stops",
      updated: (d) => `updated ${d}`,
      approxDate: "about",
      noTimetable: "No times listed",
      offset: (tm, x) => `${tm} from ${x}`,
      minutes: (a, b) => (a === b ? `+${a} min` : `+${a}–${b} min`),
      approx: "approx. pin",
      pinsNote: "Map pins are approximate unless marked “verified pin”",
      verified: "verified pin",
      map: "Map",
      findOnMap: "Find on map",
      wrongPin: "Wrong location?",
      addPin: "Add location",
      fixStops: "Stop in the wrong place, or a time is off? Tell us",
      openMaps: "Open in Google Maps",
      offline: (d) => `Offline · showing the timetable saved on ${d}`,
      loadErr: "Couldn't load the bus times. Check your internet connection and try again",
      retry: "Try again",
      km: (n) => `${n} km`,
      m: (n) => `${n} m`,
    },
  };

  const state = {
    data: null,
    lang: localStorage.getItem("lang") === "en" ? "en" : "bn",
    dir: "all",
    shown: PAGE,
    dialog: null, // { busId, highlight, dir } while the dialog is open
    cachedAt: null, // ISO time the data was saved, when it came from the offline cache
  };

  const $ = (sel) => document.querySelector(sel);
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const RED = "#c8102e";
  const TILES = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
  const TILE_OPTS = { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' };
  const L10N = () => STR[state.lang];
  const digits = (s) => (state.lang === "bn" ? String(s).replace(/[0-9]/g, (d) => BN_DIGITS[d]) : String(s));
  /** Look up a string; functions get the remaining args. Digits are localised. */
  const t = (key, ...args) => {
    const v = L10N()[key];
    return digits(typeof v === "function" ? v(...args) : v);
  };

  /* ---------- helpers ---------- */

  const lastHTML = new WeakMap();
  /** Replace el's content only when it changed. The 30-second refresh rebuilds lists, so put keyboard
      focus back on the item at the same position instead of dropping it to the top of the page.
      Every write to a container that uses this must go through it, or the comparison goes stale. */
  function setHTML(el, html) {
    if (lastHTML.get(el) === html) return;
    const items = () => [...el.querySelectorAll("button, a")];
    const at = el.contains(document.activeElement) ? items().indexOf(document.activeElement) : -1;
    el.innerHTML = html;
    lastHTML.set(el, html);
    if (at >= 0) items()[Math.min(at, items().length - 1)]?.focus({ preventScroll: true });
  }

  /** Run a DOM update as a view transition where supported. Only named elements animate
      (the next-bus rows and the featured card); the rest of the page stays live and clickable. */
  function withTransition(update) {
    if (!document.startViewTransition || reduceMotion.matches) { update(); return; }
    const root = document.documentElement;
    root.classList.add("vt-local");
    document.startViewTransition(update).finished.finally(() => root.classList.remove("vt-local"));
  }

  const esc =(s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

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

  /** Minutes since midnight -> "7:05 AM" / "সকাল ৭:০৫". */
  function fmtMin(total, { period = true } = {}) {
    const m24 = ((total % 1440) + 1440) % 1440;
    const h = Math.floor(m24 / 60), m = m24 % 60;
    const clock = `${h % 12 || 12}:${String(m).padStart(2, "0")}`;
    if (state.lang === "en") return period ? `${clock} ${h >= 12 ? "PM" : "AM"}` : clock;
    const word = h < 4 ? "রাত" : h < 12 ? "সকাল" : h < 15 ? "দুপুর" : h < 18 ? "বিকাল" : h < 20 ? "সন্ধ্যা" : "রাত";
    return digits(period ? `${word} ${clock}` : clock);
  }
  const fmtTime = (hhmm) => fmtMin(toMin(hhmm));

  /** Current Dhaka time as { day (0 = Sun), min (minutes since midnight) }. */
  function dhakaNow() {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: TZ, weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    }).formatToParts(new Date());
    const get = (k) => parts.find((p) => p.type === k).value;
    return {
      day: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday")),
      min: Number(get("hour")) * 60 + Number(get("minute")),
    };
  }

  /** Dhaka calendar date `offset` days from today, as "YYYY-MM-DD". */
  function dhakaDate(offset = 0) {
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date());
    const [y, m, d] = today.split("-").map(Number);
    return new Date(Date.UTC(y, m - 1, d + offset)).toISOString().slice(0, 10);
  }

  function eta(minutes) {
    if (minutes <= 0) return t("now");
    if (minutes < 60) return t("inMin", minutes);
    return t("inHour", Math.floor(minutes / 60), minutes % 60);
  }

  function dayLabel(offset, day, short = true) {
    if (offset === 0) return t("today");
    if (offset === 1) return t("tomorrow");
    return L10N()[short ? "daysShort" : "days"][day];
  }

  /** The current language's text: obj[keyBn] in Bangla when present, else obj[key]. */
  const pick = (obj, key, keyBn = key + "Bn") => (state.lang === "bn" && obj?.[keyBn] ? obj[keyBn] : obj?.[key]);

  /* ---------- service days & holidays ---------- */

  const isHolidayDate = (date) => (state.data.meta.holidays || []).includes(date);
  const isOffDay = (day, date) => isHolidayDate(date) || !state.data.meta.serviceDays.includes(day);

  /** Does this trip run on the given weekday/date? trip.service: "regular" (default) | "holiday" | "both". */
  function runsOn(trip, day, date) {
    if (trip.days && !trip.days.includes(day)) return false;
    const service = trip.service || "regular";
    if (service === "both") return true;
    return isOffDay(day, date) ? service === "holiday" : service === "regular";
  }

  /* ---------- places & buses ---------- */

  const place = (id) => state.data.places[id] || null;
  const placeName = (id) => {
    const p = place(id);
    if (!p) return id;
    return state.lang === "bn" ? p.nameBn || p.nameEn : p.nameEn || p.nameBn;
  };
  const placeAlt = (id) => {
    const p = place(id);
    if (!p) return "";
    return state.lang === "bn" ? p.nameEn : p.nameBn;
  };
  const busName = (bus) => (state.lang === "bn" ? bus.nameBn : bus.name);
  const busAlt = (bus) => (state.lang === "bn" ? bus.name : bus.nameBn);
  const busRoute = (bus) => digits(pick(bus, "route"));

  const namesFor = (id) => {
    const p = place(id);
    return p ? [p.nameEn, p.nameBn, ...(p.aliases || [])] : [id];
  };

  function mapUrl(id) {
    const p = place(id);
    const q = p && p.lat != null ? `${p.lat},${p.lng}` : `${p ? p.nameEn : id}, Bangladesh`;
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
  }

  /** Link to the "fix this stop" page; null until the submission form is set up (meta.contribFormUrl). */
  function fixUrl(busId, dir, stopId) {
    if (!state.data.meta.contribFormUrl) return null;
    return `contribute.html?${new URLSearchParams({ bus: busId, dir, stop: stopId })}`;
  }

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
    const dep = toMin(trip.time);
    const lo = dep + tm[stopId][0] - base[0];
    const hi = Math.max(lo, dep + tm[stopId][1] - base[1]);
    return lo === hi ? `≈ ${fmtMin(lo)}` : `≈ ${fmtMin(lo)}–${fmtMin(hi, { period: false })}`;
  }

  function tripWhere(bus, trip) {
    if (trip.dir === "up") return `${esc(placeName(trip.from || bus.stops.up[0]))} → ${t("campus")}`;
    const from = trip.from ? esc(placeName(trip.from)) : t("campus");
    const to = esc(placeName(trip.to || bus.stops.down[bus.stops.down.length - 1]));
    return `${from} → ${to}`;
  }

  function tripTags(trip) {
    const tags = [];
    if (trip.staff) tags.push(t("staff"));
    if (trip.deck === "double") tags.push(t("double"));
    if (trip.service === "holiday") tags.push(t("holidayOnly"));
    if (trip.service === "both") tags.push(t("alsoHoliday"));
    const note = pick(trip, "note");
    if (note) tags.push(esc(note));
    return tags.map((x) => `<span class="tag">${x}</span>`).join("");
  }

  /* ---------- upcoming departures ---------- */

  /** Departures from now onward over the next week, sorted. */
  function upcoming({ dir = "all", busId = null } = {}) {
    const now = dhakaNow();
    const out = [];
    for (let offset = 0; offset < 8; offset++) {
      const day = (now.day + offset) % 7;
      const date = dhakaDate(offset);
      for (const bus of state.data.buses) {
        if (busId && bus.id !== busId) continue;
        for (const trip of bus.trips) {
          if (dir !== "all" && trip.dir !== dir) continue;
          if (!runsOn(trip, day, date)) continue;
          const m = toMin(trip.time);
          if (offset === 0 && m < now.min) continue;
          out.push({ bus, trip, offset, day, wait: offset * 1440 + m - now.min });
        }
      }
      if (out.length >= 60) break;
    }
    return out.sort((a, b) => a.wait - b.wait);
  }

  /* ---------- rendering ---------- */

  function applyStaticText() {
    document.documentElement.lang = state.lang;
    document.title = t("title");
    document.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
    document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => { el.placeholder = t(el.dataset.i18nPlaceholder); });
    document.querySelectorAll("[data-i18n-label]").forEach((el) => { el.setAttribute("aria-label", t(el.dataset.i18nLabel)); });
    document.querySelectorAll(".lang button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.lang === state.lang));

    $("#offline").hidden = !state.cachedAt;
    if (state.cachedAt) {
      const saved = new Date(state.cachedAt);
      const label = isNaN(saved) ? "?" : digits(`${saved.getDate()} ${L10N().months[saved.getMonth()]}`);
      $("#offline-text").textContent = t("offline", label);
    }

    if (!state.data) return; // the timetable failed to load
    const m = state.data.meta;
    $("#source-note").textContent = t("source", m.contact);
    $("#fix-link").hidden = !m.contribFormUrl;
    const ann = m.announcement && (typeof m.announcement === "string" ? m.announcement : pick(m.announcement, "en", "bn"));
    $("#announcement").hidden = !ann;
    $("#announcement-text").textContent = ann || "";

    // one suggestion per place: its name in the current language, the other language as the label
    const seen = new Set();
    const options = [];
    for (const id of Object.keys(state.data.places)) {
      const value = placeName(id), label = placeAlt(id);
      const key = `${value}|${label}`;
      if (!value || seen.has(key)) continue;
      seen.add(key);
      options.push({ value, label });
    }
    options.sort((a, b) => a.value.localeCompare(b.value, state.lang));
    $("#place-list").innerHTML = options
      .map(({ value, label }) => `<option value="${esc(value)}"${label && label !== value ? ` label="${esc(label)}"` : ""}></option>`).join("");
  }

  function renderClock() {
    const now = dhakaNow();
    $("#clock-time").textContent = fmtMin(now.min);
    const [, mo, d] = dhakaDate(0).split("-").map(Number);
    $("#clock-day").textContent = digits(`${L10N().days[now.day]}, ${d} ${L10N().months[mo - 1]}`);
  }

  /** The signature route line: every stop as a dot, the departure stop filled, unserved stops greyed.
      Spans only: it sits inside a <button>, where block elements aren't allowed. */
  function routeStrip(bus, trip) {
    const { seq, s, e } = tripSpan(bus, trip);
    if (seq.length < 2) return "";
    const dots = seq.map((id, i) =>
      `<span class="strip-dot${i === s ? " start" : ""}${i < s || i > e ? " off" : ""}"></span>`).join("");
    return `
      <span class="strip">
        <span class="strip-line" aria-hidden="true">${dots}</span>
        <span class="strip-labels">
          <span>${esc(placeName(trip.from && !seq.includes(trip.from) ? trip.from : seq[s]))}</span>
          <span class="strip-count">${t("stopsCount", e - s + 1)}</span>
          <span>${esc(placeName(trip.to && !seq.includes(trip.to) ? trip.to : seq[e]))}</span>
        </span>
      </span>`;
  }

  /** Stable name for a departure: the same trip keeps it across filters, so a view transition can follow it. */
  const tripKey = ({ bus, trip, offset }) => `${bus.id}-${trip.dir}-${trip.time.replace(":", "")}-${offset}`.replace(/[^\w-]/g, "_");
  let lastEta = null; // the featured departure's countdown, so it rolls only when its number changes

  function renderNext() {
    const list = upcoming({ dir: state.dir });
    const now = dhakaNow();
    const today = dhakaDate(0);
    const note = $("#service-note");
    if (isHolidayDate(today)) { note.hidden = false; note.textContent = t("holidayToday"); }
    else if (isOffDay(now.day, today)) { note.hidden = false; note.textContent = t("offDay", L10N().days[now.day]); }
    else if (!list.some((x) => x.offset === 0)) { note.hidden = false; note.textContent = t("noMoreToday"); }
    else note.hidden = true;

    const [first, ...rest] = list;
    let featured = "";
    if (first) {
      const key = tripKey(first);
      const soon = first.offset === 0 && first.wait <= 15;
      const when = first.offset === 0 ? eta(first.wait) : dayLabel(first.offset, first.day, false);
      const tick = lastEta && lastEta.key === key && lastEta.lang === state.lang && lastEta.when !== when;
      lastEta = { key, when, lang: state.lang };
      featured = `
      <button class="featured" data-bus="${esc(first.bus.id)}" type="button">
        <span class="f-top">
          <span>${first.trip.dir === "up" ? t("toCampus") : t("fromCampus")}</span>
          <span class="f-eta${soon ? " soon" : ""}">${soon ? `<span class="live" aria-hidden="true"></span>` : ""}<span class="f-eta-text${tick ? " tick" : ""}">${when}</span></span>
        </span>
        <span class="f-main">
          <span class="f-time">${fmtTime(first.trip.time)}</span>
          <span class="f-bus">${esc(busName(first.bus))}<span class="alt">${esc(busAlt(first.bus))}</span></span>
        </span>
        <span class="f-where">${tripWhere(first.bus, first.trip)}${tripTags(first.trip)}</span>
        ${routeStrip(first.bus, first.trip)}
      </button>`;
    }
    setHTML($("#featured"), featured);

    const items = rest.slice(0, state.shown);
    const listEl = $("#next-list");
    listEl.hidden = !items.length && !!first;
    const seen = new Map(); // two identical departures still need different transition names
    setHTML(listEl, items.length
      ? items.map((x, i) => {
        const { bus, trip, offset, day, wait } = x;
        const key = tripKey(x), n = (seen.get(key) || 0) + 1;
        seen.set(key, n);
        return `
        <li style="view-transition-name:t-${key}-${n};--i:${Math.min(i + 1, 8)}">
          <button class="row" data-bus="${esc(bus.id)}" type="button">
            <span class="row-when">
              <span class="row-time">${fmtTime(trip.time)}</span>
              <span class="row-day">${dayLabel(offset, day)}</span>
            </span>
            <span class="row-main">
              <span class="row-bus">${esc(busName(bus))}<span class="alt">${esc(busAlt(bus))}</span>${tripTags(trip)}</span>
              <span class="row-where">${tripWhere(bus, trip)}</span>
            </span>
            <span class="row-eta ${offset === 0 && wait <= 15 ? "soon" : ""}">${offset === 0 ? eta(wait) : ""}</span>
          </button>
        </li>`;
      }).join("")
      : (first ? "" : `<li class="empty list-empty">${t("noTrips")}</li>`));

    $("#more").hidden = rest.length <= state.shown;
  }

  function renderGrid() {
    setHTML($("#bus-grid"), state.data.buses.map((bus) => {
      const nx = upcoming({ busId: bus.id })[0];
      const next = nx
        ? `${fmtTime(nx.trip.time)}${nx.offset ? ` · ${dayLabel(nx.offset, nx.day)}` : ""} · ${nx.trip.dir === "up" ? t("toCampus") : t("fromCampus")}`
        : t("noUpcoming");
      return `
        <button class="bus-card" data-bus="${esc(bus.id)}" type="button">
          <span class="bus-card-name">${esc(busName(bus))}<span class="alt">${esc(busAlt(bus))}</span></span>
          <span class="bus-card-route">${esc(busRoute(bus))}</span>
          <span class="bus-card-next">${next}</span>
        </button>`;
    }).join(""));
  }

  /* ---------- search ---------- */

  function searchBuses(query) {
    const q = norm(query);
    if (!q) return [];
    const results = [];
    for (const bus of state.data.buses) {
      const ids = [...new Set([...bus.stops.up, ...bus.stops.down, ...bus.trips.flatMap((x) => [x.from, x.to].filter(Boolean))])];
      // an exact name match beats a partial one
      const hit = ids.find((id) => namesFor(id).some((n) => norm(n) === q))
        || ids.find((id) => namesFor(id).some((n) => norm(n).includes(q)));
      if (hit) results.push({ bus, stop: hit });
    }
    return results;
  }

  function renderSearch(query, heading = "") {
    const box = $("#search-results");
    if (!norm(query)) { box.hidden = true; setHTML(box, ""); return; }
    const results = searchBuses(query);
    box.hidden = false;
    if (!results.length) {
      setHTML(box, `${heading}<p class="empty">${esc(t("noResult", query))}</p>`);
      return;
    }
    setHTML(box, heading + results.map(({ bus, stop }) => {
      const nextVia = (dir) => (dir === "up"
        ? nextAtStop(bus, "up", stop)
        : upcoming({ busId: bus.id, dir }).find((x) => passes(bus, x.trip, stop)));
      const leg = (label, x) => {
        if (!x) return `<span>${label}: —</span>`;
        const arr = arrival(bus, x.trip, stop);
        const when = x.offset === 0 ? eta(x.wait) : dayLabel(x.offset, x.day);
        return `<span>${label}: <b>${fmtTime(x.trip.time)}</b> (${when})${arr ? ` · ${t("atStop", esc(placeName(stop)), arr)}` : ""}</span>`;
      };
      const pinned = place(stop)?.lat != null;
      return `
        <div class="result">
          <div class="result-top">
            <button class="result-name" data-bus="${esc(bus.id)}" data-stop="${esc(stop)}" type="button">${esc(busName(bus))}<span class="alt">${esc(busAlt(bus))}</span></button>
            <span class="result-stop">${t("stopsAt", esc(placeName(stop)))}${pinned ? ` · <a href="${mapUrl(stop)}" target="_blank" rel="noopener">${t("map")}</a>` : ""}</span>
          </div>
          <div class="result-legs">
            ${leg(t("leaveCampus"), nextVia("down"))}
            ${leg(t("toCampusLeg"), nextVia("up"))}
          </div>
        </div>`;
    }).join(""));
  }

  function distanceKm(a, b) {
    const R = 6371, rad = Math.PI / 180;
    const dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }

  /* ---------- buses near a point (my location, or a spot picked on the map) ---------- */

  const NEAR_KM = 1.5;
  const fmtDist = (km) => (km < 1 ? t("m", Math.round(km * 1000 / 10) * 10) : t("km", km.toFixed(1)));

  /** Next trip of `bus` in `dir` that passes `stop`, timed at the stop when travel times are known.
      For "up" a trip that has already left its first stop still counts if it hasn't reached `stop` yet. */
  function nextAtStop(bus, dir, stop) {
    const now = dhakaNow();
    let best = null;
    for (let offset = 0; offset < 8 && !best; offset++) {
      const day = (now.day + offset) % 7;
      const date = dhakaDate(offset);
      for (const trip of bus.trips) {
        if (trip.dir !== dir || !runsOn(trip, day, date) || !passes(bus, trip, stop)) continue;
        const dep = toMin(trip.time);
        const tm = bus.timing?.[dir] || {};
        const { seq, s } = tripSpan(bus, trip);
        const lead = dir === "up" && tm[stop] ? tm[stop][0] - (tm[seq[s]]?.[0] ?? 0) : 0;
        const at = dep + Math.max(0, lead);
        if (offset === 0 && at < now.min) continue;
        const wait = offset * 1440 + (dir === "up" ? at : dep) - now.min;
        if (!best || wait < best.wait) best = { trip, offset, day, wait };
      }
    }
    return best;
  }

  /** For each bus, its pinned stop in `dir` closest to `pt`; nearby ones first. */
  function nearbyBuses(pt, dir) {
    const dist = new Map(Object.entries(state.data.places)
      .filter(([, p]) => p.lat != null).map(([id, p]) => [id, distanceKm(pt, p)]));
    const out = [];
    for (const bus of state.data.buses) {
      const stop = bus.stops[dir].filter((id) => dist.has(id)).sort((a, b) => dist.get(a) - dist.get(b))[0];
      if (stop) out.push({ bus, stop, km: dist.get(stop), next: nextAtStop(bus, dir, stop) });
    }
    out.sort((a, b) => a.km - b.km);
    const near = out.filter((x) => x.km <= NEAR_KM);
    return near.length ? near : out.slice(0, 3);
  }

  /** Buses that have at least one pinned stop, for the "nothing mapped near here" message. */
  const mappedBusNames = () => state.data.buses
    .filter((b) => [...b.stops.up, ...b.stops.down].some((id) => place(id)?.lat != null))
    .map(busName).join(", ");

  function nearbyHtml(pt, dir) {
    const list = nearbyBuses(pt, dir);
    if (!list.length) return `<p class="empty">${esc(t("noNearby", mappedBusNames()))}</p>`;
    const far = list[0].km > NEAR_KM;
    return (far ? `<p class="lede">${esc(t("farOnly", fmtDist(list[0].km)))}</p>` : "") + list.map(({ bus, stop, km, next }) => {
      let line = `<span>${t("noUpcoming")}</span>`;
      if (next) {
        const arr = arrival(bus, next.trip, stop);
        const when = next.offset === 0 ? eta(next.wait) : dayLabel(next.offset, next.day);
        const from = next.trip.from ? placeName(next.trip.from) : (dir === "up" ? placeName(bus.stops.up[0]) : t("campus"));
        line = dir === "up"
          ? `<span>${arr ? `${t("atStop", esc(placeName(stop)), arr)} (${when}) · ${t("leaves", esc(from), fmtTime(next.trip.time))}`
                         : `${t("leaves", esc(from), `<b>${fmtTime(next.trip.time)}</b>`)} (${when})`}</span>`
          : `<span>${t("leaves", esc(from), `<b>${fmtTime(next.trip.time)}</b>`)} (${when})${arr ? ` · ${t("atStop", esc(placeName(stop)), arr)}` : ""}</span>`;
      }
      return `
        <div class="result">
          <div class="result-top">
            <button class="result-name" data-bus="${esc(bus.id)}" data-stop="${esc(stop)}" data-dir="${dir}" type="button">${esc(busName(bus))}<span class="alt">${esc(busAlt(bus))}</span></button>
            <span class="result-stop">${t("walk", esc(placeName(stop)), fmtDist(km))} · <a href="${mapUrl(stop)}" target="_blank" rel="noopener">${t("map")}</a></span>
          </div>
          <div class="result-legs">${line}</div>
        </div>`;
    }).join("");
  }

  /** "To campus from here": buses to campus from the pinned stops nearest the student. */
  function toCampusFromHere() {
    const btn = $("#near-me");
    const label = btn.querySelector("span");
    const box = $("#search-results");
    const show = (html) => { box.hidden = false; setHTML(box, html); };
    // role="alert" so screen readers announce the failure, as the old alert() popup did
    if (!navigator.geolocation) { show(`<p class="empty" role="alert">${esc(t("noGeo"))}</p>`); return; }
    btn.disabled = true; label.textContent = t("locating");
    const done = () => { btn.disabled = false; label.textContent = t("toCampusHere"); };
    navigator.geolocation.getCurrentPosition((pos) => {
      done();
      $("#search").value = "";
      show(`<h3>${t("nearHead")}</h3>` + nearbyHtml({ lat: pos.coords.latitude, lng: pos.coords.longitude }, "up"));
    }, (err) => {
      done();
      // the browser's own message is English-only and technical; codes 1 and 3 are the common ones
      show(`<p class="empty" role="alert">${esc(err.code === 1 ? t("geoDenied") : err.code === 3 ? t("geoTimeout") : t("geoErr", err.message))}</p>`);
    }, { enableHighAccuracy: true, timeout: 10000 });
  }

  /* ---------- pick a destination on the map ---------- */

  let pickMap = null;
  let pickMarker = null;

  function openPicker() {
    const dlg = $("#pick-dialog");
    $("#pick-results").innerHTML = `<p class="lede">${t("pickHint")}</p>`;
    dlg.showModal();
    if (!window.L) { $("#pick-results").innerHTML = `<p class="empty">${t("mapOffline")}</p>`; return; }
    if (!pickMap) {
      pickMap = L.map("pick-map");
      L.tileLayer(TILES, TILE_OPTS).addTo(pickMap);
      // show where mapped stops are, so people know where suggestions are possible
      for (const [id, p] of Object.entries(state.data.places)) {
        if (p.lat == null) continue;
        L.circleMarker([p.lat, p.lng], { radius: 4, color: RED, weight: 1.5, fillColor: "#fff", fillOpacity: 1 })
          .addTo(pickMap).bindTooltip(placeName(id));
      }
      pickMap.on("click", (e) => {
        const pt = { lat: e.latlng.lat, lng: e.latlng.lng };
        if (pickMarker) pickMarker.setLatLng(e.latlng);
        else pickMarker = L.marker(e.latlng).addTo(pickMap);
        $("#pick-results").innerHTML = `<h3>${t("destHead")}</h3>` + nearbyHtml(pt, "down");
      });
    }
    requestAnimationFrame(() => {
      pickMap.invalidateSize();
      const pins = Object.values(state.data.places).filter((p) => p.lat != null).map((p) => [p.lat, p.lng]);
      if (!pickMarker) {
        if (pins.length > 1) pickMap.fitBounds(pins, { padding: [32, 32] });
        else pickMap.setView([23.7461, 90.3742], 12); // Dhaka
      }
    });
  }

  /* ---------- bus detail dialog ---------- */

  let map = null;
  let markers = new Map(); // stop id -> its pin on the dialog map
  const DRAW_MS = 700;

  /** Draw the route line from its first stop to its last, so the direction of travel shows. */
  function drawLine(m, line) {
    const path = line.getElement();
    if (!path || reduceMotion.matches) return;
    const len = path.getTotalLength();
    const reset = () => { path.style.transition = path.style.strokeDasharray = path.style.strokeDashoffset = ""; };
    path.style.strokeDasharray = path.style.strokeDashoffset = `${len}`;
    path.getBoundingClientRect(); // apply the hidden state before animating from it
    path.style.transition = `stroke-dashoffset ${DRAW_MS}ms linear`;
    path.style.strokeDashoffset = "0";
    path.addEventListener("transitionend", reset, { once: true });
    m.once("zoomstart", reset); // Leaflet redraws the path on zoom, which would cut the dash pattern short
  }

  /** A stop's name was tapped: fly the map to its pin and open the pin's label. */
  function focusPin(id) {
    const mk = markers.get(id);
    if (!map || !mk) return;
    $("#bus-map").scrollIntoView({ behavior: reduceMotion.matches ? "auto" : "smooth", block: "nearest" });
    mk.openPopup();
    const zoom = Math.max(map.getZoom(), 15);
    if (reduceMotion.matches) map.setView(mk.getLatLng(), zoom);
    else map.flyTo(mk.getLatLng(), zoom, { duration: 0.8 });
  }

  function fmtUpdated(bus) {
    if (!bus.lastUpdated) return "";
    const [y, mo, d] = bus.lastUpdated.split("-").map(Number);
    const month = L10N().months[mo - 1];
    const date = d ? `${d} ${month} ${y}` : `${month} ${y}`;
    return t("updated", `${bus.lastUpdatedApprox ? L10N().approxDate + " " : ""}${date}`);
  }

  function openBus(busId, highlight = null, dir = null) {
    const bus = state.data.buses.find((b) => b.id === busId);
    if (!bus) return;
    const hl = highlight ? norm(highlight) : null;
    const isHit = (id) => !!highlight && (id === highlight || namesFor(id).some((n) => norm(n).includes(hl)));
    const now = dhakaNow();
    const today = dhakaDate(0);
    const activeDir = dir || (upcoming({ busId })[0]?.trip.dir ?? "up");
    state.dialog = { busId, highlight, dir: activeDir };

    $("#dlg-title").innerHTML = `${esc(busName(bus))}<span class="alt">${esc(busAlt(bus))}</span>`;
    $("#dlg-route").textContent = [busRoute(bus), fmtUpdated(bus)].filter(Boolean).join(" · ");

    const trips = bus.trips.filter((x) => x.dir === activeDir);
    const firstNext = trips.find((x) => runsOn(x, now.day, today) && toMin(x.time) >= now.min);
    const timetable = trips.map((x) => {
      const past = !runsOn(x, now.day, today) || toMin(x.time) < now.min;
      const extra = [
        x.from && activeDir === "up" && x.from !== bus.stops.up[0] ? placeName(x.from) : null,
        x.to ? `→ ${placeName(x.to)}` : null,
        x.staff ? t("staff") : null,
        x.service === "holiday" ? t("holidayOnly") : x.service === "both" ? t("alsoHoliday") : null,
        pick(x, "note"),
      ].filter(Boolean).join(" · ");
      return `<span class="tt ${x === firstNext ? "next" : past ? "past" : ""}">${fmtTime(x.time)}${extra ? `<small>${esc(extra)}</small>` : ""}</span>`;
    }).join("") || `<span class="lede">${t("noTimetable")}</span>`;

    const first = bus.stops[activeDir][0];
    const pins = bus.stops[activeDir].map((id) => ({ id, p: place(id) })).filter((x) => x.p?.lat != null);
    const hasMap = pins.length > 0 && !!window.L;
    const stops = bus.stops[activeDir].map((id) => {
      const p = place(id) || {};
      const hint = pick(p, "hintEn", "hintBn");
      const off = bus.timing?.[activeDir]?.[id];
      const pinned = p.lat != null;
      // what we know about the stop sits under its name; the right side is only for links
      const meta = [
        off && (off[0] || off[1]) && id !== first ? t("offset", L10N().minutes(off[0], off[1]), placeName(first)) : "",
        pinned && p.verified ? t("verified") : "",
      ].filter(Boolean).join(" · ");
      const name = hasMap && pinned
        ? `<button class="stop-pin-btn" type="button" data-pin="${esc(id)}">${esc(placeName(id))}</button>`
        : esc(placeName(id));
      const report = fixUrl(bus.id, activeDir, id);
      return `<li class="${isHit(id) ? "hit" : ""}">
        <span class="stop-name">${name}<span class="alt">${esc(placeAlt(id))}</span>${hint ? `<span class="hint">${esc(hint)}</span>` : ""}${meta ? `<span class="hint num">${esc(meta)}</span>` : ""}</span>
        <span class="stop-side">
          ${report ? `<a class="map-link" href="${esc(report)}">${t(pinned ? "wrongPin" : "addPin")}</a>` : ""}
          <a class="map-link" href="${mapUrl(id)}" target="_blank" rel="noopener" title="${t("openMaps")}"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10c0 5-8 12-8 12s-8-7-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>${t(pinned ? "map" : "findOnMap")}</a>
        </span>
      </li>`;
    }).join("");

    const notes = pick(bus, "notes");
    const stopsNote = pick(bus, "stopsNote");

    $("#dlg-body").innerHTML = `
      ${notes ? `<p class="note">${esc(notes)}</p>` : ""}
      <div>
        <div class="seg dlg-tabs" role="group" aria-label="${t("direction")}">
          <button type="button" data-d="up" aria-pressed="${activeDir === "up"}">${t("toCampus")}</button>
          <button type="button" data-d="down" aria-pressed="${activeDir === "down"}">${t("fromCampus")}</button>
        </div>
        <h3>${t("timetable")}</h3>
        <div class="timetable">${timetable}</div>
      </div>
      ${hasMap ? `<div id="bus-map" class="map" role="region" aria-label="${t("map")}"></div>` : ""}
      <div>
        <h3>${t("stops")}</h3>
        ${pins.some((x) => !x.p.verified) ? `<p class="hint pins-note">${t("pinsNote")}</p>` : ""}
        <ol class="stops">${stops}</ol>
        ${stopsNote ? `<p class="note stops-note">${esc(stopsNote)}</p>` : ""}
      </div>
      <p><a class="btn" href="${$("#report").href}" target="_blank" rel="noopener">${t("report")}</a></p>`;

    const body = $("#dlg-body");
    body.querySelectorAll("[data-d]").forEach((b) => b.addEventListener("click", () => openBus(busId, highlight, b.dataset.d)));
    body.querySelectorAll("[data-pin]").forEach((b) => b.addEventListener("click", () => focusPin(b.dataset.pin)));

    const dlg = $("#bus-dialog");
    if (!dlg.open) dlg.showModal();

    if (map) { map.remove(); map = null; }
    markers = new Map();
    if (hasMap) {
      map = L.map("bus-map", { scrollWheelZoom: false });
      L.tileLayer(TILES, TILE_OPTS).addTo(map);
      const latlngs = pins.map(({ p }) => [p.lat, p.lng]);
      const line = latlngs.length > 1 ? L.polyline(latlngs, { color: RED, weight: 3, opacity: 0.6 }).addTo(map) : null;
      pins.forEach(({ id, p }, i) => {
        const hit = isHit(id);
        // the first stop is filled, like the departure dot on the route strip
        markers.set(id, L.circleMarker([p.lat, p.lng], {
          radius: hit ? 8 : 6, color: RED, weight: 2, fillColor: hit || i === 0 ? RED : "#fff", fillOpacity: 1, className: "stop-pin",
        }).addTo(map).bindPopup(`<b>${esc(placeName(id))}</b><br>${esc(placeAlt(id))}<br><span class="pin-state">${t(p.verified ? "verified" : "approx")}</span><br><a href="${mapUrl(id)}" target="_blank" rel="noopener">${t("openMaps")}</a>`));
      });
      const m = map, pinsInOrder = [...markers.values()];
      requestAnimationFrame(() => {
        m.invalidateSize();
        if (latlngs.length > 1) m.fitBounds(latlngs, { padding: [24, 24] });
        else m.setView(latlngs[0], 16);
        // Leaflet creates the pins' SVG only once the map has a view, so stagger them now
        const last = Math.max(1, pinsInOrder.length - 1);
        pinsInOrder.forEach((mk, i) => mk.getElement()?.style.setProperty("--d", `${Math.round((i / last) * DRAW_MS)}ms`));
        if (line) drawLine(m, line);
      });
    }
  }

  /* ---------- wiring ---------- */

  function renderLive() {
    renderClock();
    renderNext();
    renderGrid();
    if ($("#search").value) renderSearch($("#search").value);
  }

  function renderAll() {
    applyStaticText();
    renderLive();
    if ($("#bus-dialog").open && state.dialog) openBus(state.dialog.busId, state.dialog.highlight, state.dialog.dir);
  }

  function bind() {
    const dirButtons = document.querySelectorAll("#dir-filter button");
    dirButtons.forEach((b) => {
      b.addEventListener("click", () => {
        if (b.getAttribute("aria-pressed") === "true") return;
        dirButtons.forEach((x) => x.setAttribute("aria-pressed", x === b)); // outside the transition, so the pill slides live
        withTransition(() => {
          state.dir = b.dataset.dir;
          state.shown = PAGE;
          renderNext();
        });
      });
    });

    document.querySelectorAll(".lang button").forEach((b) => {
      b.addEventListener("click", () => {
        state.lang = b.dataset.lang;
        localStorage.setItem("lang", state.lang);
        renderAll();
      });
    });

    $("#more").addEventListener("click", () => withTransition(() => { state.shown += PAGE; renderNext(); }));

    document.addEventListener("click", (e) => {
      const el = e.target.closest("[data-bus]");
      if (!el) return;
      if ($("#pick-dialog").open) $("#pick-dialog").close();
      openBus(el.dataset.bus, el.dataset.stop || $("#search").value || null, el.dataset.dir || null);
    });

    $("#search").addEventListener("input", (e) => renderSearch(e.target.value));
    $("#near-me").addEventListener("click", toCampusFromHere);
    $("#pick-map-btn").addEventListener("click", openPicker);
    const pick = $("#pick-dialog");
    $("#pick-close").addEventListener("click", () => pick.close());
    pick.addEventListener("click", (e) => { if (e.target === pick) pick.close(); });

    const dlg = $("#bus-dialog");
    $("#dlg-close").addEventListener("click", () => dlg.close());
    dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
    // the map stays until the next openBus replaces it, so it doesn't vanish while the dialog fades out
    dlg.addEventListener("close", () => { state.dialog = null; });

    // a phone wakes a backgrounded tab late; show fresh times straight away
    document.addEventListener("visibilitychange", () => { if (!document.hidden) renderLive(); });
  }

  /** Refresh just after each minute starts, so the clock and countdowns change on time. */
  function everyMinute() {
    setTimeout(() => { renderLive(); everyMinute(); }, 60000 - (Date.now() % 60000) + 50);
  }

  async function init() {
    try {
      const res = await fetch("data/buses.json", { cache: "no-cache" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      state.data = await res.json();
      state.cachedAt = res.headers.get("x-lalbus-cached"); // set by sw.js when offline
    } catch (err) {
      setHTML($("#featured"), "");
      setHTML($("#next-list"), `<li class="list-empty"><p class="empty" role="alert">${esc(t("loadErr"))}</p><button id="retry" class="btn btn-sm" type="button">${esc(t("retry"))}</button></li>`);
      $("#retry").addEventListener("click", () => location.reload());
      applyStaticText();
      console.error(err);
      return;
    }
    // nothing to measure against until some stop has a pin
    const anyPins = Object.values(state.data.places).some((p) => p.lat != null);
    $("#near-me").hidden = !anyPins;
    $("#pick-map-btn").hidden = !anyPins;
    bind();
    renderAll();
    setTimeout(() => document.body.classList.remove("intro"), 1500); // the entrance plays once, not on every refresh
    everyMinute();
  }

  init();

  // Offline support (served over https or localhost only)
  if ("serviceWorker" in navigator) {
    const register = () => navigator.serviceWorker.register("sw.js").catch(() => {});
    if (document.readyState === "complete") register();
    else window.addEventListener("load", register);
  }
})();
