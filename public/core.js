// Generic part of the calendar: loads the theme's scene, picks the layout
// (wide / tall) from the screen shape, draws the 24 numbers, opens photos.
//
// A theme (public/themes/<name>/) provides:
//   scene.svg   SVG elements drawn behind the numbers (fragment, no <svg> root).
//               data-tall="<transform>" moves an element in the tall layout;
//               class "only-wide" / "only-tall" shows it in one layout only.
//   theme.css   colours, body background, scene animations.
//   theme.js    window.THEME = {
//     layouts: { wide: { viewBox }, tall: { viewBox, minRatio } },  // tall is optional
//     spots: [{ day, kind, cx, cy, r | x, y, w, h, ..., tall: { ...overrides } }],
//     outline(s, attrs, parent, h)  -> the spot's shape (also used as photo clip)
//     drawClosed(s, g, h)           -> how a closed spot looks
//     drawPeek?(s, g, h)            -> how an opened spot looks (default h.defaultPeek: photo in the outline)
//     peek?: false                  -> opened days look like open ones (no photo in the shape)
//     numberSize?(s), init?(h)
//   }
//   h = helpers { el, starPoints, center, svg, defaultPeek }
// In the tall layout a spot with `tall` moves there; its old place keeps a
// decoration without number unless tall.decor === false.
(() => {
  const NS = "http://www.w3.org/2000/svg";
  const T = window.THEME;
  const body = document.body;
  const id = body.dataset.id;
  const theme = body.dataset.theme;
  const params = new URLSearchParams(location.search);
  // Preview of another day (works locally in DEV mode, and on the server only for the admin).
  let testDate = /^\d{4}-\d{2}-\d{2}$/.test(params.get("testDate") || "") ? params.get("testDate") : null;
  const q = () => (testDate ? `?testDate=${testDate}` : "");
  const SEEN_KEY = `ak_seen_${id}`;

  const svg = document.getElementById("scene");
  const backdrop = document.getElementById("backdrop");
  const layer = document.getElementById("spots");
  const svgSpots = document.getElementById("scene-spots");

  const el = (name, attrs = {}, parent) => {
    const e = document.createElementNS(NS, name);
    for (const [k, v] of Object.entries(attrs)) if (v !== undefined) e.setAttribute(k, v);
    if (parent) parent.appendChild(e);
    return e;
  };
  function starPoints(cx, cy, r, inner = 0.5, points = 5) {
    const pts = [];
    for (let i = 0; i < points * 2; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / points;
      const rr = i % 2 ? r * inner : r * 1.25;
      pts.push(`${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)}`);
    }
    return pts.join(" ");
  }
  const center = (s) => (s.r ? [s.cx, s.cy] : [s.x + s.w / 2, s.y + s.h / 2]);
  const h = { el, starPoints, center, svg, defaultPeek: (s, g) => defaultPeek(s, g) };

  // ---------- layout ----------
  let layout = "wide";
  function pickLayout() {
    const tall = T.layouts.tall;
    return tall && innerHeight / innerWidth >= (tall.minRatio || 1.3) ? "tall" : "wide";
  }
  function applyLayout() {
    svg.setAttribute("viewBox", T.layouts[layout].viewBox);
    svgSpots.setAttribute("viewBox", T.layouts[layout].viewBox);
    body.classList.toggle("layout-tall", layout === "tall");
    body.classList.toggle("layout-wide", layout === "wide");
    for (const e of backdrop.querySelectorAll("[data-tall]")) {
      if (!e.hasAttribute("data-wide")) e.setAttribute("data-wide", e.getAttribute("transform") || "");
      const t = layout === "tall" ? e.getAttribute("data-tall") : e.getAttribute("data-wide");
      t ? e.setAttribute("transform", t) : e.removeAttribute("transform");
    }
  }
  const place = (s) => (layout === "tall" && s.tall ? { ...s, ...s.tall } : s);

  // ---------- drawing ----------
  function numberSize(s) {
    if (T.numberSize) return T.numberSize(s);
    const m = s.r ? s.r * 1.9 : Math.min(s.w, s.h);
    return Math.max(18, Math.min(46, m * 0.62));
  }
  function defaultPeek(s, g) {
    const clip = el("clipPath", { id: `clip${s.day}` }, g);
    T.outline(s, {}, clip, h);
    const [cx, cy] = center(s);
    const size = s.r ? s.r * 2.6 : Math.max(s.w, s.h);
    const img = el("image", { x: cx - size / 2, y: cy - size / 2, width: size, height: size, preserveAspectRatio: "xMidYMid slice", "clip-path": `url(#clip${s.day})` }, g);
    img.setAttribute("href", `/${id}/day/${s.day}${q()}`);
    T.outline(s, { fill: "none", class: "peek-frame" }, g, h);
  }
  function draw(s, state) {
    const g = el("g", { class: `spot ${state}`, "data-day": s.day, role: "button", tabindex: 0, "aria-label": String(s.day) });
    const [cx, cy] = center(s);
    if (state === "seen" && T.peek !== false) {
      T.drawPeek ? T.drawPeek(s, g, h) : defaultPeek(s, g);
      const bx = cx + (s.r ? s.r * 0.75 : s.w / 2 - 4), by = cy - (s.r ? s.r * 0.75 : s.h / 2 - 4);
      el("circle", { cx: bx, cy: by, r: 13, class: "badge" }, g);
      el("text", { x: bx, y: by, class: "num small" }, g).textContent = s.day;
    } else {
      T.drawClosed(s, g, h);
      el("text", { x: cx, y: cy, class: "num", "font-size": numberSize(s) }, g).textContent = s.day;
    }
    return g;
  }
  function drawDecor(s) {
    const g = el("g", { class: "decor", "aria-hidden": "true" });
    T.drawClosed(s, g, h);
    return g;
  }

  // ---------- state ----------
  let open = 0;
  const seen = new Set(readSeen());
  function readSeen() {
    try { return JSON.parse(localStorage.getItem(SEEN_KEY) || "[]"); } catch { return []; }
  }
  function saveSeen() {
    try { localStorage.setItem(SEEN_KEY, JSON.stringify([...seen])); } catch {}
  }
  function render() {
    layer.textContent = "";
    if (layout === "tall") for (const s of T.spots) if (s.tall && s.tall.decor !== false) layer.appendChild(drawDecor(s));
    for (const s0 of T.spots) {
      const s = place(s0);
      const state = s.day > open ? "locked" : seen.has(s.day) ? "seen" : s.day === open && open < 24 ? "today" : "ready";
      layer.appendChild(draw(s, state));
    }
  }

  // ---------- viewer ----------
  const viewer = document.getElementById("viewer");
  const photo = document.getElementById("photo");
  function show(day) {
    photo.src = `/${id}/day/${day}${q()}`;
    viewer.hidden = false;
    requestAnimationFrame(() => viewer.classList.add("on"));
    if (!testDate && !seen.has(day)) { seen.add(day); saveSeen(); }
  }
  function hide() {
    viewer.classList.remove("on");
    setTimeout(() => { viewer.hidden = true; photo.removeAttribute("src"); render(); }, 250);
  }
  document.getElementById("close").addEventListener("click", hide);
  viewer.addEventListener("click", (e) => { if (e.target === viewer) hide(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !viewer.hidden) hide(); });

  function activate(g) {
    const day = Number(g.dataset.day);
    if (day > open) { g.classList.remove("wiggle"); void g.getBBox(); g.classList.add("wiggle"); return; }
    show(day);
  }
  layer.addEventListener("click", (e) => { const g = e.target.closest(".spot"); if (g) activate(g); });
  layer.addEventListener("keydown", (e) => {
    const g = e.target.closest(".spot");
    if (g && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); activate(g); }
  });

  // ---------- start ----------
  async function refresh() {
    const r = await fetch(`/${id}/state${q()}`);
    if (r.status === 401) return location.reload();
    const data = await r.json();
    if (data.admin) adminBar(data.year);
    if (data.open !== open) { open = data.open; render(); }
    updateBar();
  }

  // ---------- admin: date bar to preview any day ----------
  let bar = null, barYear = null;
  function adminBar(year) {
    barYear = year;
    if (bar) return;
    bar = document.createElement("div");
    bar.id = "adminbar";
    bar.innerHTML = '<button data-step="-1" aria-label="früher">‹</button><span></span><button data-step="1" aria-label="später">›</button><button data-live>Live</button>';
    document.body.appendChild(bar);
    bar.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.hasAttribute("data-live")) testDate = null;
      else {
        const day = Math.min(24, Math.max(1, (testDate ? Number(testDate.slice(8)) : open || 0) + Number(b.dataset.step)));
        testDate = `${barYear}-12-${String(day).padStart(2, "0")}`;
      }
      history.replaceState(null, "", location.pathname + q());
      refresh();
    });
  }
  function updateBar() {
    if (!bar) return;
    bar.querySelector("span").textContent = testDate ? `${Number(testDate.slice(8))}.${Number(testDate.slice(5, 7))}.` : `Live (${open})`;
    bar.classList.toggle("preview", !!testDate);
  }
  async function start() {
    backdrop.innerHTML = await (await fetch(`/assets/themes/${theme}/scene.svg`)).text();
    layout = pickLayout();
    applyLayout();
    if (T.init) T.init(h);
    render();
    await refresh();
    body.classList.add("ready");
  }
  addEventListener("resize", () => {
    const next = pickLayout();
    if (next !== layout) { layout = next; applyLayout(); render(); }
  });
  setInterval(refresh, 5 * 60e3); // picks up the new day if the page stays open over midnight
  document.addEventListener("visibilitychange", () => { if (!document.hidden) refresh(); });
  start();
})();
