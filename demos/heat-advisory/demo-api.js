// Browser-only stand-in for api.py, so the site can be tried without a Python server.
// It answers the same requests with the same heat index formula, levels and rules.
// Different from the real system: classroom readings are samples kept in this browser tab,
// and there are no MQTT sensors. The forecast is real, straight from Open-Meteo.
(() => {
  const DEMO_USER = { username: "demo", password: "demo", name: "Demo staff" };
  const STALE_MINUTES = 60;
  const MAX_READINGS = 300;
  const SENSOR_EVERY = 12000;             // ms between new sample readings
  const STAFF_HOLD = 10 * 60000;          // sensors leave a room alone this long after staff add to it
  const WEATHER_TTL = 600000;
  const STORE = "heatDemoReadings";
  const SESSION = "heatDemoSession";
  const WEATHER = "heatDemoWeather";

  const LEVELS = [
    [52, "extreme-danger", "Extreme danger", "Online only", [
      "No in-person classes",
      "Switch to online classes (synchronous or asynchronous)",
      "Alert the school clinic",
    ]],
    [42, "danger", "Danger", "In-person mornings, asynchronous afternoon", [
      "No uniform: civilian clothes allowed",
      "No outdoor PE, flag ceremony, or drills",
      "Shorter class periods and water breaks every 30 minutes",
      "Move afternoon classes to asynchronous",
    ]],
    [33, "extreme-caution", "Extreme caution", "In-person", [
      "Civilian or PE clothes allowed",
      "Move PE indoors or shorten it",
      "More water breaks",
    ]],
    [27, "caution", "Caution", "In-person", [
      "Normal classes and uniform",
      "Remind students to bring water",
    ]],
    [-100, "normal", "Normal", "In-person", ["Normal classes and uniform"]],
  ];

  // Sample classrooms: [room, air temperature °C, humidity %]
  const ROOMS = [
    ["101", 33.1, 62], ["102", 32.4, 60], ["103", 34.2, 64], ["104", 31.0, 58],
    ["201", 34.8, 63], ["202", 33.6, 59], ["Library", 27.5, 55], ["Computer Lab", 25.4, 50],
  ];

  // ---------- same maths as api.py ----------
  function roundHalfEven(x) {               // Python's round()
    const f = Math.floor(x), d = x - f;
    if (d !== 0.5) return Math.round(x);
    return f % 2 === 0 ? f : f + 1;
  }
  function getLevel(hi) {
    const [, key, name, class_mode, actions] = LEVELS.find((l) => roundHalfEven(hi) >= l[0]);
    return { key, name, class_mode, actions };
  }
  function heatIndex(tempC, rh) {
    const t = tempC * 9 / 5 + 32;           // work in Fahrenheit
    let hi = 0.5 * (t + 61 + (t - 68) * 1.2 + rh * 0.094);
    if ((hi + t) / 2 >= 80) {
      hi = -42.379 + 2.04901523 * t + 10.14333127 * rh
        - 0.22475541 * t * rh - 0.00683783 * t * t
        - 0.05481717 * rh * rh + 0.00122874 * t * t * rh
        + 0.00085282 * t * rh * rh - 0.00000199 * t * t * rh * rh;
      if (rh < 13 && t >= 80 && t <= 112) hi -= ((13 - rh) / 4) * Math.sqrt((17 - Math.abs(t - 95)) / 17);
      else if (rh > 85 && t >= 80 && t <= 87) hi += ((rh - 85) / 10) * ((87 - t) / 5);
    }
    return Number(((hi - 32) * 5 / 9).toFixed(1));
  }

  // ---------- storage (this tab only) ----------
  const memory = {};                        // used if the browser blocks sessionStorage
  const read = (k) => { try { return JSON.parse(sessionStorage.getItem(k)); } catch { return memory[k] ?? null; } };
  const write = (k, v) => { memory[k] = v; try { sessionStorage.setItem(k, JSON.stringify(v)); } catch { /* keep in memory */ } };
  const drop = (k) => { delete memory[k]; try { sessionStorage.removeItem(k); } catch { /* nothing stored */ } };

  const stamp = (ms) => {                   // local time without a zone, like datetime.isoformat()
    const d = new Date(ms), p = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
  };
  const newId = (items) => items.reduce((m, r) => Math.max(m, r.id), 0) + 1;
  function append(items, room, temp_c, humidity, entered_by, at = Date.now()) {
    const heat_index = heatIndex(temp_c, humidity);
    const r = { id: newId(items), time: stamp(at), room, temp_c, humidity, heat_index, level: getLevel(heat_index).key, entered_by };
    items.push(r);
    return r;
  }

  function load() {
    let items = read(STORE);
    if (!items) {
      items = [];
      ROOMS.forEach(([room, t, h], i) => append(items, room, t, h, "sensor", Date.now() - (ROOMS.length - i) * 20000));
      write(STORE, items);
    }
    return items;
  }
  const save = (items) => write(STORE, items.slice(-MAX_READINGS));

  // Two sample rooms report a slightly different reading every few seconds, like the simulated sensors.
  function sensors() {
    const items = load(), now = Date.now();
    const last = items.filter((r) => r.entered_by === "sensor").at(-1);
    if (last && now - new Date(last.time) < SENSOR_EVERY) return items;
    const held = new Set(items.filter((r) => r.entered_by !== "sensor" && now - new Date(r.time) < STAFF_HOLD).map((r) => r.room));
    const jitter = (n) => (Math.random() * 2 - 1) * n;
    ROOMS.filter(([room]) => !held.has(room)).sort(() => Math.random() - 0.5).slice(0, 2).forEach(([room, t, h]) =>
      append(items, room, Number((t + jitter(0.4)).toFixed(1)), Number((h + jitter(2)).toFixed(1)), "sensor"));
    save(items);
    return items;
  }

  // ---------- routes ----------
  class ApiError extends Error {
    constructor(status, detail) { super(String(detail)); this.status = status; this.detail = detail; }
  }
  function staff(headers) {
    const s = read(SESSION), auth = headers.Authorization || "";
    if (!auth) throw new ApiError(401, "Login required");
    if (!s || auth !== `Bearer ${s.token}`) throw new ApiError(401, "Invalid session. Please log in again.");
    if (Date.now() > s.expires) { drop(SESSION); throw new ApiError(401, "Session expired. Please log in again."); }
    return s;
  }

  function status() {
    const latest = new Map();
    sensors().forEach((r) => latest.set(r.room, r));
    const rooms = [...latest.values()].map((r) => {
      const pub = { ...r };
      delete pub.entered_by;
      const age = Math.round((Date.now() - new Date(r.time)) / 60000);
      return { ...pub, level: getLevel(r.heat_index), age_minutes: age, stale: age > STALE_MINUTES };
    }).sort((a, b) => (a.room < b.room ? -1 : a.room > b.room ? 1 : 0));
    const worst = rooms.filter((r) => !r.stale).reduce((m, r) => (!m || r.heat_index > m.heat_index ? r : m), null);
    return { rooms, worst, stale_after_minutes: STALE_MINUTES };
  }

  function levels() {
    const up = [...LEVELS].reverse();
    return up.map(([min, key, name, class_mode, actions], i) => ({
      key, name, class_mode, actions, min_heat_index: min,
      range: i === 0 ? `Below ${up[1][0]}°C` : i === up.length - 1 ? `${min}°C and above` : `${min}–${up[i + 1][0] - 1}°C`,
    }));
  }

  const realFetch = window.fetch.bind(window);
  function summarise(w) {
    const cur = w.current, curHi = heatIndex(cur.temperature_2m, cur.relative_humidity_2m);
    const today = (cur.time || "").slice(0, 10), days = new Map(), h = w.hourly;
    h.time.forEach((t, i) => {              // school hours only (6 am to 5 pm), grouped per day
      const date = t.slice(0, 10), hour = Number(t.slice(11, 13));
      const temp = h.temperature_2m[i], rh = h.relative_humidity_2m[i];
      if (date === today || temp == null || rh == null || hour < 6 || hour > 17) return;
      const hi = heatIndex(temp, rh);
      const day = days.get(date) || { date, max_heat_index: hi, danger_hours: [] };
      day.max_heat_index = Math.max(day.max_heat_index, hi);
      if (roundHalfEven(hi) >= 42) day.danger_hours.push(`${hour}:00`);
      days.set(date, day);
    });
    const forecast = [...days.values()].map((d) => {
      const n = d.danger_hours.length;
      const suspension_risk = roundHalfEven(d.max_heat_index) >= 52 || n >= 4 ? "High" : n >= 1 ? "Medium" : "Low";
      return { ...d, level: getLevel(d.max_heat_index), suspension_risk };
    });
    return {
      current: { temp_c: cur.temperature_2m, humidity: cur.relative_humidity_2m, heat_index: curHi, level: getLevel(curHi) },
      forecast, updated_at: stamp(Date.now()),
    };
  }
  async function weather() {
    const cached = read(WEATHER);
    if (cached && Date.now() - cached.at < WEATHER_TTL) return cached.data;
    try {
      const res = await realFetch("https://api.open-meteo.com/v1/forecast?latitude=15.49&longitude=120.97"
        + "&current=temperature_2m,relative_humidity_2m&hourly=temperature_2m,relative_humidity_2m&forecast_days=4&timezone=Asia%2FManila");
      if (!res.ok) throw new Error(res.status);
      const data = summarise(await res.json());
      write(WEATHER, { at: Date.now(), data });
      return data;
    } catch {
      if (cached) return cached.data;       // service is down: show the last good result
      throw new ApiError(502, "Weather service unavailable. Try again later.");
    }
  }

  function addReading(body, who) {
    const { room, temp_c, humidity } = body;
    const inRange = (n, lo, hi) => typeof n === "number" && n >= lo && n <= hi;
    if (typeof room !== "string" || !room || room.length > 30 || !inRange(temp_c, -10, 60) || !inRange(humidity, 0, 100)) {
      throw new ApiError(422, []);
    }
    const items = load(), r = append(items, room.trim(), temp_c, humidity, who.name);
    save(items);
    return r;
  }

  async function handle(method, url, headers, body) {
    const path = url.pathname, one = path.match(/^\/readings\/(\d+)$/);
    if (method === "GET" && path === "/status") return status();
    if (method === "GET" && path === "/levels") return levels();
    if (method === "GET" && path === "/weather") return weather();
    if (method === "POST" && path === "/login") {
      if (String(body.username).trim().toLowerCase() !== DEMO_USER.username || body.password !== DEMO_USER.password) {
        throw new ApiError(401, "Invalid username or password");
      }
      const s = { token: `demo-${Date.now()}`, username: DEMO_USER.username, name: DEMO_USER.name, expires: Date.now() + 3600000 };
      write(SESSION, s);
      return { access_token: s.token, token_type: "bearer", expires_in: 3600, user: { username: s.username, name: s.name } };
    }
    if (method === "POST" && path === "/logout") { drop(SESSION); return { ok: true }; }
    if (method === "GET" && path === "/readings") { staff(headers); return load().slice(-Number(url.searchParams.get("limit") || 100)); }
    if (method === "POST" && path === "/readings") return addReading(body, staff(headers));
    if (method === "DELETE" && one) {
      staff(headers);
      save(load().filter((r) => r.id !== Number(one[1])));
      return { deleted: Number(one[1]) };
    }
    throw new ApiError(404, "Not Found");
  }

  // auth.js calls fetch("/status") and so on. Those are answered here; anything else goes out as normal.
  window.fetch = async (input, init = {}) => {
    if (typeof input !== "string" || !input.startsWith("/")) return realFetch(input, init);
    const reply = (code, data) => new Response(JSON.stringify(data), { status: code, headers: { "Content-Type": "application/json" } });
    try {
      const body = init.body ? JSON.parse(init.body) : {};
      return reply(200, await handle(init.method || "GET", new URL(input, location.origin), init.headers || {}, body));
    } catch (err) {
      return reply(err.status || 500, { detail: err.detail ?? "Something went wrong in the demo." });
    }
  };

  window.heatDemo = { heatIndex, getLevel, summarise };   // for checking against api.py

  // ---------- what visitors see ----------
  const bar = document.createElement("div");
  bar.className = "demo-bar";
  bar.innerHTML = '<span><b>Demo:</b> sample readings, live forecast</span><a href="../../index.html#projects">Back to portfolio</a>';
  document.body.prepend(bar);

  const form = document.querySelector("#loginForm");
  if (form) {
    form.querySelector(".sub").textContent = "Demo account filled in for you. Just press Sign In.";
    form.querySelector("#user").value = DEMO_USER.username;
    form.querySelector("#pass").value = DEMO_USER.password;
  }
})();
