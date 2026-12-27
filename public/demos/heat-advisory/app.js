// Needs auth.js loaded first (api, login, logout, isLoggedIn, currentUser).
// Every number, level name, class mode and action comes from the API. Nothing is hardcoded here.
const $ = (s) => document.querySelector(s);
const page = document.body.dataset.page;
const NAV = [["Home", "index.html"], ["Classrooms", "classrooms.html"], ["Forecast", "forecast.html"], ["Readings", "readings.html"]];
let LEVELS = [];                                        // from /levels, lowest to highest

function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
}
const pill = (key, text) => el("span", `pill lv-${key}`, text);
const levelName = (key) => LEVELS.find((l) => l.key === key)?.name || key;
const roomLabel = (r) => (/^\d+$/.test(r) ? `Room ${r}` : r);
const clock = (t) => new Date(t).toLocaleTimeString("en-PH", { hour: "numeric", minute: "2-digit" });
const loadLevels = async () => { LEVELS = await api("/levels"); };

// Display wording used by the design. The API keeps its own values; only the text shown changes.
const modeText = (m) => (/^in-person$/i.test(m) ? "Face-to-face" : m);
const riskText = (r) => (r === "Medium" ? "Moderate" : r);
const hour12 = (h) => `${h % 12 || 12} ${h < 12 ? "am" : "pm"}`;
function hourRanges(hours) {                            // ["11:00","12:00","13:00"] -> "11 am to 2 pm"
  const hs = hours.map((h) => parseInt(h, 10)).filter((n) => !Number.isNaN(n)).sort((a, b) => a - b);
  const runs = [];
  for (const h of hs) {
    const last = runs[runs.length - 1];
    if (last && h === last[1] + 1) last[1] = h; else runs.push([h, h]);
  }
  return runs.map(([a, b]) => `${hour12(a)} to ${hour12(b + 1)}`).join(", ");
}

// ---------- motion helpers ----------
// Rule of thumb: animate a change the person should notice (new data, new level, new row).
// Never replay an entrance just because the page auto-refreshed.
const EASE = "cubic-bezier(0.23, 1, 0.32, 1)";
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

function anim(node, frames, opts) {                     // Web Animations API, never throws
  if (!node || !node.animate) return Promise.resolve();
  try { return node.animate(frames, { easing: EASE, ...opts }).finished.catch(() => {}); }
  catch { return Promise.resolve(); }
}
const NUDGE = [{ opacity: 0.3, transform: "translateY(4px)", filter: "blur(2px)" }, { opacity: 1, transform: "none", filter: "blur(0px)" }];
const nudge = (node) => anim(node, calm() ? [{ opacity: 0.3 }, { opacity: 1 }] : NUDGE, { duration: 320 });

function swap(node, text) {                             // set text; if it changed, ease the new value in
  if (!node || node.textContent === text) return;
  node.textContent = text;
  nudge(node);
}
const stagger = (node, i) => node.style.setProperty("--i", Math.min(i, 10));   // capped so long lists never feel slow

function revealOnView(node) {                           // adds .in once the node scrolls into view
  if (!node || node.classList.contains("in") || node.dataset.watching) return;
  if (!("IntersectionObserver" in window)) { node.classList.add("in"); return; }
  node.dataset.watching = "1";
  const io = new IntersectionObserver(([e]) => {
    if (e.isIntersecting) { node.classList.add("in"); io.disconnect(); }
  }, { rootMargin: "0px 0px -10% 0px" });
  io.observe(node);
}

function say(text, isError = false) {
  const m = $("#msg");
  m.textContent = text;
  m.className = "msg " + (isError ? "error" : "ok");
  anim(m, calm() ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: "translateY(-4px)" }, { opacity: 1, transform: "none" }], { duration: 240 });
  if (isError && !calm()) {                             // a failed login shakes the form
    anim($("#loginForm"), [
      { transform: "translateX(0)" }, { transform: "translateX(-6px)" }, { transform: "translateX(5px)" },
      { transform: "translateX(-3px)" }, { transform: "translateX(0)" },
    ], { duration: 320, easing: "ease-out" });
  }
}

// ---------- log out confirmation ----------
// A native <dialog>: it traps focus, closes on Escape, and dims the page behind it.
function confirmLogout() {
  const doLogout = () => { logout(); location.href = "login.html"; };
  if (document.querySelector("#logoutDialog")) return;
  if (!window.HTMLDialogElement) { if (confirm("Log out?")) doLogout(); return; }   // very old browsers
  const d = el("dialog", "dialog");
  d.id = "logoutDialog";
  d.setAttribute("aria-labelledby", "logoutTitle");
  d.setAttribute("aria-describedby", "logoutText");
  d.innerHTML = `<h2 id="logoutTitle">Log out?</h2>
    <p id="logoutText">You will need to sign in again to add or remove readings.</p>
    <div class="dialog-actions">
      <button type="button" class="btn ghost" data-act="cancel">Cancel</button>
      <button type="button" class="btn" data-act="ok">Log out</button>
    </div>`;
  document.body.append(d);
  const close = () => {
    d.classList.add("closing");
    const done = () => { d.close(); d.remove(); };
    if (calm()) done(); else setTimeout(done, 150);
  };
  d.addEventListener("cancel", (e) => { e.preventDefault(); close(); });             // Escape key
  d.addEventListener("click", (e) => { if (e.target === d) close(); });              // click outside the card
  d.querySelector('[data-act="cancel"]').onclick = close;
  d.querySelector('[data-act="ok"]').onclick = doLogout;
  d.showModal();                                                                      // focus starts on Cancel, the safe choice
}

// ---------- header and footer (edit the nav once, here) ----------
function chrome() {
  const here = location.pathname.split("/").pop() || "index.html";
  const top = $("#top");
  top.className = "top";
  top.innerHTML = `<a class="brand" href="index.html">Cabanatuan School Heat Advisory</a>
    <nav>${NAV.map(([t, h]) => `<a href="${h}"${h === here ? ' class="on"' : ""}>${t}</a>`).join("")}</nav><div class="who"></div>`;
  const who = top.querySelector(".who");
  if (isLoggedIn()) {
    const name = currentUser()?.name || "Staff";
    const out = el("button", "link", "Log out");
    out.onclick = confirmLogout;
    const av = el("span", "avatar");
    av.title = name;                                   // hover shows the name
    av.setAttribute("role", "img");
    av.setAttribute("aria-label", `Signed in as ${name}`);
    av.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="9.5" r="4"/><path d="M4 24c0-5 3.6-8.5 8-8.5s8 3.5 8 8.5z"/></svg>';
    who.append(out, av);
  } else {
    const a = el("a", "", "Staff log in");
    a.href = "login.html";
    who.append(a);
  }
  top.insertAdjacentHTML("afterend", '<p id="msg" class="msg" role="status"></p>');
  const foot = $("#foot");
  foot.className = "foot";
  foot.textContent = "Cabanatuan City, Nueva Ecija";
}

// ---------- Home ----------
async function loadHome() {
  const s = await api("/status");
  const w = s.worst;
  const key = w ? w.level.key : "none";

  $("#level").className = `card lv-${key}`;
  swap($("#lvName"), w ? w.level.name : "No recent readings");
  swap($("#lvRoom"), w ? roomLabel(w.room) : "--");
  swap($("#lvHi"), w ? `${w.heat_index.toFixed(1)}°C` : "--");
  swap($("#lvMode"), w ? modeText(w.level.class_mode) : "--");

  const actions = $("#lvActions");
  const items = w ? w.level.actions : [`No readings in the last ${s.stale_after_minutes} minutes`];
  actions.replaceChildren(...items.map((a) => el("li", "", a)));
  if (actions.dataset.key !== key) { actions.dataset.key = key; nudge(actions); }

  const scale = $("#scale");
  scale.classList.add("reveal");
  scale.replaceChildren(...LEVELS.map((l, i) => {
    const d = el("div", `lv-${l.key}${w && w.level.key === l.key ? " on" : ""}`);
    stagger(d, i);
    d.append(el("strong", "", l.name), el("span", "", l.range));
    return d;
  }));
  revealOnView(scale);
}

// ---------- Classrooms ----------
const PAGE = 10;                                        // rows shown before "See More"
let rooms = [], filter = "all", shown = PAGE;
const lastHi = new Map();                               // room -> last heat index, to spot live changes
let changed = new Set();                                // rooms whose number moved since the last refresh
let roomsSeen = false;

async function loadRooms() {
  const next = (await api("/status")).rooms.sort((a, b) => b.heat_index - a.heat_index);
  changed = new Set(next.filter((r) => lastHi.has(r.room) && lastHi.get(r.room) !== r.heat_index).map((r) => r.room));
  next.forEach((r) => lastHi.set(r.room, r.heat_index));
  rooms = next;
  $("#updated").textContent = `Heat index per room, hottest first. Last updated ${clock(new Date())}.`;
  drawRooms(roomsSeen ? -1 : 0);                        // entrance only on the very first paint
  roomsSeen = true;
  changed = new Set();
}

// enterFrom: rows at or after this index animate in (-1 = none, used for auto refresh)
function drawRooms(enterFrom = -1) {
  if (filter !== "all" && !rooms.some((r) => r.level.key === filter)) filter = "all";
  const bar = $("#filters");
  bar.replaceChildren(el("span", "show", "Show"));
  const add = (key, label, n) => {
    const b = el("button", `pill ${key === "all" ? "all" : "lv-" + key}${filter === key ? " on" : ""}`, `${label} (${n})`);
    b.onclick = () => { filter = key; shown = PAGE; drawRooms(0); };   // changing the filter re-enters the rows
    bar.append(b);
  };
  add("all", "All rooms", rooms.length);
  for (const l of [...LEVELS].reverse()) {
    const n = rooms.filter((r) => r.level.key === l.key).length;
    if (n) add(l.key, l.name, n);
  }

  const matching = rooms.filter((r) => filter === "all" || r.level.key === filter);
  const body = $("#rows");
  body.replaceChildren();
  if (!matching.length) {
    const tr = el("tr"), td = el("td", "empty", "No room readings yet.");
    td.colSpan = 6;
    tr.append(td);
    body.append(tr);
  }
  matching.slice(0, shown).forEach((r, i) => body.append(roomRow(r, enterFrom >= 0 && i >= enterFrom ? i - enterFrom : -1)));

  $("#moreWrap").hidden = matching.length <= shown;
  $("#more").onclick = () => { const from = shown; shown += PAGE; drawRooms(from); };
}

function roomRow(r, i = -1) {
  const tr = el("tr", `${r.stale ? "stale" : ""}${i >= 0 ? " enter" : ""}`.trim());
  if (i >= 0) stagger(tr, i);
  const room = el("td", "room", roomLabel(r.room));
  if (r.stale) room.append(el("small", "", `Offline, last seen ${clock(r.time)}`));
  const level = el("td");
  level.append(pill(r.level.key, r.level.name));
  const hi = el("td", "hi", `${r.heat_index.toFixed(1)}°C`);
  tr.append(room, level, hi, el("td", "air", `${r.temp_c}°C`), el("td", "hum", `${r.humidity}%`), el("td", "mode", modeText(r.level.class_mode)));
  if (i < 0 && changed.has(r.room)) nudge(hi);          // live refresh: only the number that moved eases in
  return tr;
}

// ---------- Forecast ----------
async function loadForecast() {
  const w = await api("/weather");
  const c = w.current;
  $("#now").className = `now lv-${c.level.key}`;
  swap($("#nowLv"), c.level.name);
  swap($("#nowMsg"), c.level.actions.join(". ") + ".");
  swap($("#nowHum"), `${c.humidity}%`);
  swap($("#nowHi"), `${c.heat_index}°C`);
  $("#days").replaceChildren(...w.forecast.map((d, i) => {
    const tr = el("tr");
    stagger(tr, i);
    const date = new Date(`${d.date}T00:00`).toLocaleDateString("en-PH", { weekday: "long", month: "short", day: "numeric" });
    tr.append(el("td", "day", date), el("td", "peak", `${Number(d.max_heat_index).toFixed(1)}°C`),
      el("td", "", d.danger_hours.length ? hourRanges(d.danger_hours) : "None"),
      el("td", "risk", riskText(d.suspension_risk)), el("td", "mode", modeText(d.level.class_mode)));
    return tr;
  }));
}

// ---------- Readings (staff only) ----------
async function loadTable(flashNewest = false) {
  const data = (await api("/readings?limit=50")).reverse();
  const rows = $("#rows");
  rows.replaceChildren();
  if (!data.length) rows.append(Object.assign(el("tr"), { innerHTML: '<td colspan="8" class="empty">No readings yet.</td>' }));
  for (const r of data) {
    const tr = el("tr");
    const cells = [new Date(r.time).toLocaleString("en-PH", { dateStyle: "long", timeStyle: "short" }), r.room, r.temp_c, r.humidity, r.heat_index.toFixed(1)];
    cells.forEach((v) => tr.append(el("td", "", String(v))));
    const lv = el("td"); lv.append(pill(r.level, levelName(r.level)));
    const del = el("button", "btn", "Remove");
    del.onclick = () => run(async () => {
      if (!confirm("Remove this reading?")) return;
      const gone = anim(tr, calm() ? [{ opacity: 1 }, { opacity: 0 }] : [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateX(-8px)" }], { duration: 180, fill: "forwards" });
      try { await api(`/readings/${r.id}`, "DELETE"); }
      catch (err) { tr.getAnimations().forEach((a) => a.cancel()); throw err; }   // delete failed: bring the row back
      await gone;
      await loadTable();
    });
    const act = el("td"); act.append(del);
    tr.append(lv, el("td", "", r.entered_by || ""), act);
    rows.append(tr);
    if (flashNewest && r === data[0]) {                 // the row you just added slides in from above
      anim(tr, calm() ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: "translateY(-6px)" }, { opacity: 1, transform: "none" }], { duration: 320 });
    }
  }
}

// ---------- Login ----------
function startLogin() {
  const p = new URLSearchParams(location.search).get("next");
  const next = /^[a-z]+\.html$/.test(p || "") ? p : "readings.html";
  if (isLoggedIn()) { location.href = next; return; }
  const pass = $("#pass"), eye = $("#togglePass");
  if (eye) eye.onclick = () => {                        // show / hide the password
    const show = pass.type === "password";
    const { selectionStart: a, selectionEnd: b } = pass;
    pass.type = show ? "text" : "password";
    eye.dataset.shown = String(show);
    eye.setAttribute("aria-label", show ? "Hide password" : "Show password");
    pass.focus();
    try { pass.setSelectionRange(a, b); } catch {}      // keep the cursor where it was
  };
  $("#loginForm").onsubmit = (e) => {
    e.preventDefault();
    run(async () => { await login($("#user").value.trim(), $("#pass").value); location.href = next; });
  };
}

// ---------- start ----------
const run = async (fn) => { try { await fn(); } catch (err) { say(err.message, true); } };
const every = (fn, ms) => setInterval(() => fn().catch(() => {}), ms);

chrome();
if (page === "home") run(async () => { await loadLevels(); await loadHome(); every(loadHome, 15000); });
if (page === "classrooms") run(async () => { await loadLevels(); await loadRooms(); every(loadRooms, 15000); });
if (page === "forecast") run(loadForecast);
if (page === "login") startLogin();
if (page === "readings") {
  if (!isLoggedIn()) location.href = "login.html?next=readings.html";
  window.addEventListener("auth:logout", () => { location.href = "login.html?next=readings.html"; });
  $("#addForm").onsubmit = (e) => {
    e.preventDefault();
    run(async () => {
      await api("/readings", "POST", { room: $("#rRoom").value.trim(), temp_c: Number($("#rTemp").value), humidity: Number($("#rHum").value) });
      e.target.reset();
      say("Reading added.");
      await loadTable(true);
    });
  };
  if (isLoggedIn()) run(async () => { await loadLevels(); await loadTable(); });
}