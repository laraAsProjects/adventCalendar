// Advent calendar server. No dependencies, just Node (>= 18).
//
// Several calendars can run side by side. Each one has its own id (= URL
// path, e.g. /fotos/), its own password and its own media folder:
//   data/calendars.json      config (passwords, secret) - never committed
//   data/<id>/01.jpg ... 24.jpg   the photos - never committed
//
// The server enforces both locks: without the password nothing is shown,
// and day N is only served from December N (Swiss time) on.

const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const ROOT = __dirname;
const DATA_DIR = process.env.DATA_DIR || path.join(ROOT, "data");
const PUBLIC_DIR = path.join(ROOT, "public");
const PORT = Number(process.env.PORT || 3000);
// DEV=1 allows ?testDate=2026-12-05 to pretend another day for everyone. Never set on
// the server; there, only the admin (adminPassword in calendars.json) may do that.
const DEV = process.env.DEV === "1";
const TIME_ZONE = "Europe/Zurich";
const COOKIE_DAYS = 30;

function loadConfig() {
  const file = path.join(DATA_DIR, "calendars.json");
  const cfg = JSON.parse(fs.readFileSync(file, "utf8"));
  if (!cfg.secret || cfg.secret.length < 16) throw new Error("calendars.json: 'secret' missing or too short");
  if (cfg.adminPassword !== undefined && String(cfg.adminPassword).length < 8) throw new Error("calendars.json: 'adminPassword' too short (min. 8)");
  for (const [id, cal] of Object.entries(cfg.calendars || {})) {
    if (!/^[A-Za-z0-9-]+$/.test(id)) throw new Error(`calendar id '${id}': use only letters, digits, -`);
    if (!cal.password) throw new Error(`calendar '${id}': password missing`);
    if (cal.password === cfg.adminPassword) throw new Error(`calendar '${id}': password must differ from adminPassword`);
    cal.year = Number(cal.year || new Date().getFullYear());
    cal.theme = cal.theme || "classic";
    if (!/^[a-z0-9-]+$/.test(cal.theme)) throw new Error(`calendar '${id}': bad theme name`);
  }
  return cfg;
}
const config = loadConfig();

// ---------- dates ----------

function todayInZurich(now = new Date()) {
  // en-CA formats as YYYY-MM-DD
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

// How many doors are open on a given date (0 = none, 24 = all).
function openDoors(cal, dateStr) {
  const [y, m, d] = dateStr.split("-").map(Number);
  if (y < cal.year || (y === cal.year && m < 12)) return 0;
  if (y === cal.year && m === 12) return Math.min(d, 24);
  return 24; // after the year's December: everything stays open
}

// ?testDate=YYYY-MM-DD pretends another day: only locally (DEV) or for the admin.
function effectiveDate(url, role) {
  const t = url.searchParams.get("testDate");
  if ((DEV || role === "admin") && t && /^\d{4}-\d{2}-\d{2}$/.test(t)) return t;
  return todayInZurich();
}

// ---------- login cookie ----------

function sign(text) {
  return crypto.createHmac("sha256", config.secret).update(text).digest("base64url");
}
// Two roles: "guest" (the calendar's shared password) and "admin" (the
// server-wide adminPassword: may preview any date with ?testDate=).
function passwordTag(cal, role) {
  // Changing a password logs out everyone who used it.
  return sign("pw:" + (role === "admin" ? config.adminPassword : cal.password)).slice(0, 12);
}
function makeCookieValue(id, cal, role) {
  const exp = Date.now() + COOKIE_DAYS * 864e5;
  return `${exp}.${role}.${sign(`${id}.${exp}.${role}.${passwordTag(cal, role)}`)}`;
}
// Returns "guest", "admin" or null.
function loginRole(req, id, cal) {
  const cookies = Object.fromEntries((req.headers.cookie || "").split(";").map((c) => c.trim().split("=")).filter((p) => p.length === 2));
  const v = cookies["ak_" + id];
  if (!v) return null;
  const [exp, role, mac] = v.split(".");
  if (!exp || !mac || Number(exp) < Date.now()) return null;
  if (role !== "guest" && !(role === "admin" && config.adminPassword)) return null;
  return safeEqual(mac, sign(`${id}.${exp}.${role}.${passwordTag(cal, role)}`)) ? role : null;
}
function safeEqual(a, b) {
  const ha = crypto.createHash("sha256").update(String(a)).digest();
  const hb = crypto.createHash("sha256").update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

// ---------- brute-force protection: 10 wrong passwords per 15 min per IP ----------

const attempts = new Map();
function clientIp(req) {
  const fwd = req.headers["x-forwarded-for"];
  return (fwd ? fwd.split(",")[0] : req.socket.remoteAddress || "").trim();
}
function tooManyAttempts(ip) {
  const a = attempts.get(ip);
  return a && a.reset > Date.now() && a.count >= 10;
}
function noteFailure(ip) {
  const a = attempts.get(ip);
  if (!a || a.reset < Date.now()) attempts.set(ip, { count: 1, reset: Date.now() + 15 * 60e3 });
  else a.count++;
}

// ---------- responses ----------

const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".ico": "image/x-icon" };

function send(res, status, body, headers = {}) {
  res.writeHead(status, {
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
    "X-Frame-Options": "DENY",
    ...headers,
  });
  res.end(body);
}
function sendFile(res, file, headers = {}) {
  fs.readFile(file, (err, buf) => {
    if (err) return send(res, 404, "Not found");
    send(res, 200, buf, { "Content-Type": TYPES[path.extname(file).toLowerCase()] || "application/octet-stream", ...headers });
  });
}
function themeFor(cal, url) {
  // DEV only: ?theme=<name> previews another design.
  const t = url.searchParams.get("theme");
  if (DEV && t && /^[a-z0-9-]+$/.test(t) && fs.existsSync(path.join(PUBLIC_DIR, "themes", t))) return t;
  return cal.theme;
}
function sendPage(res, name, id, theme) {
  const html = fs.readFileSync(path.join(PUBLIC_DIR, name), "utf8").replaceAll("{{ID}}", id).replaceAll("{{THEME}}", theme);
  send(res, 200, html, { "Content-Type": TYPES[".html"], "Cache-Control": "no-store" });
}

function findMedia(id, day) {
  const nn = String(day).padStart(2, "0");
  for (const ext of [".jpg", ".jpeg", ".png", ".webp"]) {
    const f = path.join(DATA_DIR, id, nn + ext);
    if (fs.existsSync(f)) return f;
  }
  return null;
}

function readBody(req, limit = 2000) {
  return new Promise((resolve, reject) => {
    let data = "";
    req.on("data", (c) => {
      data += c;
      if (data.length > limit) { reject(new Error("too big")); req.destroy(); }
    });
    req.on("end", () => resolve(data));
  });
}

// ---------- routes ----------
//   /assets/...            page code and themes (public, no secrets)
//   /<id>/                 login page or calendar
//   /<id>/login   POST     {password}
//   /<id>/state            {open: n}
//   /<id>/day/<n>          the photo of day n (only if unlocked)

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://x");
    const parts = url.pathname.split("/").filter(Boolean);

    // /assets/<file> or /assets/themes/<theme>/<file>
    const assetOk = (p) => /^[\w-]+(\.[\w-]+)*$/.test(p);
    if (parts[0] === "assets" && (parts.length === 2 || (parts.length === 4 && parts[1] === "themes")) && parts.slice(1).every(assetOk)) {
      return sendFile(res, path.join(PUBLIC_DIR, ...parts.slice(1)), { "Cache-Control": "no-cache" });
    }

    const id = parts[0];
    const cal = id && config.calendars[id];
    if (!cal) return send(res, 404, "Not found");
    if (parts.length === 1 && !url.pathname.endsWith("/")) {
      return send(res, 302, "", { Location: `/${id}/${url.search}` });
    }
    const action = parts[1] || "";

    if (action === "login" && req.method === "POST") {
      const ip = clientIp(req);
      if (tooManyAttempts(ip)) return send(res, 429, "Too many attempts");
      let pw = "";
      try { pw = JSON.parse(await readBody(req)).password || ""; } catch { return send(res, 400, "Bad request"); }
      const role = safeEqual(pw, cal.password) ? "guest" : config.adminPassword && safeEqual(pw, config.adminPassword) ? "admin" : null;
      if (!role) { noteFailure(ip); return send(res, 401, "Wrong password"); }
      const secure = req.headers["x-forwarded-proto"] === "https" ? "; Secure" : "";
      return send(res, 204, "", {
        "Set-Cookie": `ak_${id}=${makeCookieValue(id, cal, role)}; Path=/${id}/; Max-Age=${COOKIE_DAYS * 86400}; HttpOnly; SameSite=Lax${secure}`,
      });
    }

    const role = loginRole(req, id, cal);
    const loggedIn = role !== null;

    if (action === "" && parts.length === 1) return sendPage(res, loggedIn ? "calendar.html" : "login.html", id, themeFor(cal, url));
    if (!loggedIn) return send(res, 401, "Login needed");

    if (action === "state") {
      return send(res, 200, JSON.stringify({ open: openDoors(cal, effectiveDate(url, role)), admin: role === "admin" || undefined, year: role === "admin" ? cal.year : undefined }), { "Content-Type": "application/json", "Cache-Control": "no-store" });
    }

    if (action === "day" && parts.length === 3 && /^\d{1,2}$/.test(parts[2])) {
      const day = Number(parts[2]);
      if (day < 1 || day > 24) return send(res, 404, "Not found");
      if (day > openDoors(cal, effectiveDate(url, role))) return send(res, 403, "Not yet");
      const file = findMedia(id, day);
      if (!file) return send(res, 404, "Not found");
      return sendFile(res, file, { "Cache-Control": "private, max-age=3600" });
    }

    return send(res, 404, "Not found");
  } catch (err) {
    console.error(err);
    send(res, 500, "Error");
  }
});

server.listen(PORT, () => {
  console.log(`Advent calendar on http://localhost:${PORT}  calendars: ${Object.keys(config.calendars).map((c) => "/" + c + "/").join(" ")}${DEV ? "  (DEV: ?testDate=YYYY-MM-DD allowed)" : ""}`);
});
