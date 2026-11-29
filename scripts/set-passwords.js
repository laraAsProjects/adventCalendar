// Creates or updates /data/calendars.json (passwords) on the server.
// Run inside the container, from ~/server:
//   docker compose run --rm advent node scripts/set-passwords.js photos:nordic other:classic
// Each argument = calendar id, optionally :theme. Asks for the admin password
// and one password per calendar. Enter keeps an existing password.
// Keeps everything else in the file (secret, other calendars) and saves a
// backup copy of the old file first. Never deletes anything.
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const readline = require("readline");

const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, "..", "data");
const FILE = path.join(DATA_DIR, "calendars.json");

(async () => {
  const specs = process.argv.slice(2).map((a) => { const [id, theme] = a.split(":"); return { id, theme }; });
  for (const s of specs) {
    if (!/^[A-Za-z0-9-]+$/.test(s.id)) { console.log(`STOPP: ungueltiger Kalendername '${s.id}'`); process.exit(1); }
    if (s.theme && !fs.existsSync(path.join(__dirname, "..", "public", "themes", s.theme))) { console.log(`STOPP: Design '${s.theme}' gibt es nicht`); process.exit(1); }
  }

  let cfg = { calendars: {} };
  if (fs.existsSync(FILE)) {
    cfg = JSON.parse(fs.readFileSync(FILE, "utf8"));
    cfg.calendars = cfg.calendars || {};
    console.log(`Bestehende Datei gefunden: Kalender ${Object.keys(cfg.calendars).join(", ") || "(keine)"}`);
  }
  cfg.secret = cfg.secret || crypto.randomBytes(24).toString("hex");

  // Line reader that works both typed and piped (no lines get lost).
  const rl = readline.createInterface({ input: process.stdin, terminal: false });
  const lines = [], waiting = [];
  let ended = false;
  rl.on("line", (l) => (waiting.length ? waiting.shift()(l) : lines.push(l)));
  rl.on("close", () => { ended = true; while (waiting.length) waiting.shift()(null); });
  const nextLine = () => (lines.length ? Promise.resolve(lines.shift()) : ended ? Promise.resolve(null) : new Promise((r) => waiting.push(r)));
  async function ask(label, current, minLen) {
    for (;;) {
      const hint = current ? " (Enter = so lassen)" : "";
      process.stdout.write(`${label}${hint}: `);
      const line = await nextLine();
      if (line === null) { console.log("\nSTOPP: Eingabe abgebrochen, nichts gespeichert."); process.exit(1); }
      const v = line.trim();
      if (!v && current) return current;
      if (v.length < minLen) { console.log(`  zu kurz, mindestens ${minLen} Zeichen`); continue; }
      console.log(`  gespeichert wird: [${v}]`);
      return v;
    }
  }

  cfg.adminPassword = await ask("Admin-Passwort (nur fuer dich, Datumsleiste)", cfg.adminPassword, 8);
  for (const s of specs) {
    const cal = cfg.calendars[s.id] || {};
    for (;;) {
      cal.password = await ask(`Passwort fuer '${s.id}'`, cal.password, 4);
      if (cal.password !== cfg.adminPassword) break;
      console.log("  muss anders sein als das Admin-Passwort");
      cal.password = undefined;
    }
    cal.year = cal.year || new Date().getFullYear();
    if (s.theme) cal.theme = s.theme;
    cfg.calendars[s.id] = cal;
  }
  rl.close();

  if (fs.existsSync(FILE)) {
    const backup = `${FILE}.backup-${new Date().toISOString().replace(/[:.]/g, "-")}`;
    fs.copyFileSync(FILE, backup);
    console.log(`Sicherung der alten Datei: ${path.basename(backup)}`);
  }
  fs.writeFileSync(FILE + ".tmp", JSON.stringify(cfg, null, 2) + "\n", { mode: 0o600 });
  fs.renameSync(FILE + ".tmp", FILE);
  console.log("FERTIG. Kalender:");
  for (const [id, c] of Object.entries(cfg.calendars)) console.log(`  /${id}/  Design: ${c.theme || "classic"}  Jahr: ${c.year}`);
})();
