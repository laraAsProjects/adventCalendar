// Draws the 24 numbers into the scene and opens the photos.
(() => {
  const NS = "http://www.w3.org/2000/svg";
  const id = document.body.dataset.id;
  const testDate = new URLSearchParams(location.search).get("testDate");
  const q = testDate ? `?testDate=${encodeURIComponent(testDate)}` : "";
  const SEEN_KEY = `ak_seen_${id}`;

  // Where each day sits in the scene (same coordinates as the SVG viewBox).
  // r = round spot, w/h = rectangular spot. kind = how it looks.
  const SPOTS = [
    { day: 1, kind: "window", x: 330, y: 610, w: 80, h: 80 },
    { day: 8, kind: "window", x: 460, y: 610, w: 80, h: 80 },
    { day: 17, kind: "window", x: 590, y: 610, w: 80, h: 80 },
    { day: 20, kind: "window", x: 330, y: 760, w: 80, h: 80 },
    { day: 5, kind: "window", x: 590, y: 760, w: 80, h: 80 },
    { day: 24, kind: "door", x: 455, y: 760, w: 90, h: 168 },
    { day: 13, kind: "attic", cx: 500, cy: 490, r: 34 },
    { day: 23, kind: "chimney", x: 603, y: 418, w: 44, h: 38 },
    { day: 11, kind: "window", x: 798, y: 838, w: 50, h: 50 },
    { day: 3, kind: "door", x: 872, y: 848, w: 52, h: 92 },
    { day: 15, kind: "ornament", cx: 118, cy: 640, r: 26, color: "#d43c3c" },
    { day: 7, kind: "ornament", cx: 182, cy: 745, r: 27, color: "#e0a526" },
    { day: 22, kind: "ornament", cx: 100, cy: 855, r: 28, color: "#3a78c9" },
    { day: 10, kind: "ornament", cx: 872, cy: 640, r: 23, color: "#e0a526" },
    { day: 19, kind: "ornament", cx: 915, cy: 728, r: 24, color: "#d43c3c" },
    { day: 6, kind: "belly", cx: 720, cy: 1040, r: 34 },
    { day: 2, kind: "present", x: 255, y: 1030, w: 92, h: 82, color: "#c8323c", ribbon: "#f2c84b" },
    { day: 16, kind: "present", x: 368, y: 1052, w: 72, h: 62, color: "#2f7a4f", ribbon: "#f4f4f4" },
    { day: 12, kind: "sled", x: 515, y: 1086, w: 135, h: 36 },
    { day: 9, kind: "mailbox", x: 812, y: 998, w: 78, h: 52 },
    { day: 21, kind: "star", cx: 180, cy: 150, r: 36 },
    { day: 4, kind: "star", cx: 430, cy: 235, r: 30 },
    { day: 14, kind: "star", cx: 645, cy: 105, r: 28 },
    { day: 18, kind: "moon", cx: 820, cy: 170, r: 58 },
  ];

  const el = (name, attrs = {}, parent) => {
    const e = document.createElementNS(NS, name);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    if (parent) parent.appendChild(e);
    return e;
  };

  function starPoints(cx, cy, r) {
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rr = i % 2 ? r * 0.5 : r * 1.25;
      pts.push(`${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)}`);
    }
    return pts.join(" ");
  }

  // The outline of a spot, used both for drawing and as the clip for the photo peek.
  function outline(s, attrs, parent) {
    if (s.kind === "star") return el("polygon", { points: starPoints(s.cx, s.cy, s.r), ...attrs }, parent);
    if (s.r) return el("circle", { cx: s.cx, cy: s.cy, r: s.r, ...attrs }, parent);
    const rx = s.kind === "door" ? Math.min(s.w / 2, 30) : s.kind === "mailbox" ? 22 : 4;
    return el("rect", { x: s.x, y: s.y, width: s.w, height: s.h, rx, ...attrs }, parent);
  }

  function center(s) {
    return s.r ? [s.cx, s.cy] : [s.x + s.w / 2, s.y + s.h / 2];
  }

  function drawClosed(s, g) {
    const [cx, cy] = center(s);
    switch (s.kind) {
      case "window": {
        outline(s, { fill: "#ffcf6b" }, g);
        const half = s.w / 2;
        el("rect", { x: s.x + 3, y: s.y + 3, width: half - 4, height: s.h - 6, fill: "#7a4a30", rx: 2 }, g);
        el("rect", { x: s.x + half + 1, y: s.y + 3, width: half - 4, height: s.h - 6, fill: "#7a4a30", rx: 2 }, g);
        el("rect", { x: s.x - 6, y: s.y + s.h - 2, width: s.w + 12, height: 9, rx: 4, fill: "#fbfdff" }, g);
        el("rect", { x: s.x, y: s.y, width: s.w, height: s.h, rx: 4, fill: "none", stroke: "#3a2418", "stroke-width": 5 }, g);
        break;
      }
      case "door":
        outline(s, { fill: "#5e3a26", stroke: "#3a2418", "stroke-width": 5 }, g);
        el("circle", { cx: s.x + s.w - 13, cy: s.y + s.h * 0.6, r: 4, fill: "#e8c15a" }, g);
        break;
      case "attic":
        outline(s, { fill: "#7a4a30", stroke: "#3a2418", "stroke-width": 6 }, g);
        break;
      case "chimney":
        outline(s, { fill: "#8a4a36", stroke: "#5e2c20", "stroke-width": 3 }, g);
        break;
      case "ornament":
        el("line", { x1: s.cx, y1: s.cy - s.r - 10, x2: s.cx, y2: s.cy - s.r, stroke: "#ddd", "stroke-width": 2 }, g);
        el("rect", { x: s.cx - 6, y: s.cy - s.r - 4, width: 12, height: 7, rx: 2, fill: "#c9b37a" }, g);
        outline(s, { fill: s.color }, g);
        el("ellipse", { cx: s.cx - s.r * 0.35, cy: s.cy - s.r * 0.4, rx: s.r * 0.25, ry: s.r * 0.15, fill: "#fff", opacity: 0.45 }, g);
        break;
      case "belly":
        outline(s, { fill: "#eef3fa", stroke: "#c9d6e6", "stroke-width": 3 }, g);
        break;
      case "present":
        outline(s, { fill: s.color }, g);
        el("rect", { x: cx - 7, y: s.y, width: 14, height: s.h, fill: s.ribbon }, g);
        el("path", { d: `M${cx} ${s.y} q-22 -22 -26 -4 q6 8 26 4 q22 -22 26 -4 q-6 8 -26 4`, fill: "none", stroke: s.ribbon, "stroke-width": 6 }, g);
        break;
      case "sled":
        outline(s, { fill: "#b3402f", stroke: "#7a2a1f", "stroke-width": 3 }, g);
        break;
      case "mailbox":
        outline(s, { fill: "#2f6db5", stroke: "#204d82", "stroke-width": 3 }, g);
        el("rect", { x: s.x + s.w - 6, y: s.y - 14, width: 6, height: 24, fill: "#d43c3c" }, g);
        break;
      case "star":
        outline(s, { fill: "#ffd34d", stroke: "#ffefa8", "stroke-width": 3 }, g);
        break;
      case "moon":
        outline(s, { fill: "#fff3c4" }, g);
        el("circle", { cx: s.cx - 22, cy: s.cy - 16, r: 9, fill: "#eadfae" }, g);
        el("circle", { cx: s.cx + 20, cy: s.cy + 22, r: 6, fill: "#eadfae" }, g);
        break;
    }
  }

  function drawPeek(s, g) {
    // Opened before: the photo shows through the spot, the number moves to a badge.
    const clipId = `clip${s.day}`;
    const clip = el("clipPath", { id: clipId }, g);
    outline(s, {}, clip);
    const [cx, cy] = center(s);
    const size = s.r ? s.r * 2.6 : Math.max(s.w, s.h);
    const img = el("image", { x: cx - size / 2, y: cy - size / 2, width: size, height: size, preserveAspectRatio: "xMidYMid slice", "clip-path": `url(#${clipId})` }, g);
    img.setAttributeNS("http://www.w3.org/1999/xlink", "href", `/${id}/day/${s.day}${q}`);
    img.setAttribute("href", `/${id}/day/${s.day}${q}`);
    outline(s, { fill: "none", stroke: "#ffd76a", "stroke-width": 4 }, g);
  }

  function numberSize(s) {
    const m = s.r ? s.r * 1.9 : Math.min(s.w, s.h);
    return Math.max(18, Math.min(46, m * 0.62));
  }

  function draw(s, state) {
    const g = el("g", { class: `spot ${state}`, "data-day": s.day, role: "button", tabindex: 0, "aria-label": String(s.day) });
    const [cx, cy] = center(s);
    if (state === "seen") {
      drawPeek(s, g);
      el("circle", { cx: cx + (s.r ? s.r * 0.75 : s.w / 2 - 4), cy: cy - (s.r ? s.r * 0.75 : s.h / 2 - 4), r: 13, fill: "#1b2a4a", stroke: "#ffd76a", "stroke-width": 2 }, g);
      const t = el("text", { x: cx + (s.r ? s.r * 0.75 : s.w / 2 - 4), y: cy - (s.r ? s.r * 0.75 : s.h / 2 - 4), class: "num small" }, g);
      t.textContent = s.day;
    } else {
      drawClosed(s, g);
      const t = el("text", { x: cx, y: cy, class: "num", "font-size": numberSize(s) }, g);
      t.textContent = s.day;
    }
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

  const layer = document.getElementById("spots");
  function render() {
    layer.textContent = "";
    for (const s of SPOTS) {
      const state = s.day > open ? "locked" : seen.has(s.day) ? "seen" : s.day === open && open < 24 ? "today" : "ready";
      layer.appendChild(draw(s, state));
    }
  }

  // ---------- viewer ----------
  const viewer = document.getElementById("viewer");
  const photo = document.getElementById("photo");
  function show(day) {
    photo.src = `/${id}/day/${day}${q}`;
    viewer.hidden = false;
    requestAnimationFrame(() => viewer.classList.add("on"));
    if (!seen.has(day)) { seen.add(day); saveSeen(); }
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
    if (day > open) {
      g.classList.remove("wiggle"); void g.getBBox(); g.classList.add("wiggle");
      return;
    }
    show(day);
  }
  layer.addEventListener("click", (e) => { const g = e.target.closest(".spot"); if (g) activate(g); });
  layer.addEventListener("keydown", (e) => {
    const g = e.target.closest(".spot");
    if (g && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); activate(g); }
  });

  // ---------- background stars ----------
  const sky = document.getElementById("sky-stars");
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 260; i++) {
    const x = -1500 + rnd() * 4000, y = -2500 + rnd() * 3200;
    el("circle", { cx: x.toFixed(0), cy: y.toFixed(0), r: (0.8 + rnd() * 2).toFixed(1), class: rnd() < 0.3 ? "twinkle" : "", style: `animation-delay:${(rnd() * 4).toFixed(1)}s` }, sky);
  }

  // ---------- load ----------
  async function refresh() {
    const r = await fetch(`/${id}/state${q}`);
    if (r.status === 401) return location.reload();
    const next = (await r.json()).open;
    if (next !== open) { open = next; render(); }
  }
  render();
  refresh();
  // Pick up the new day if the page stays open over midnight.
  setInterval(refresh, 5 * 60e3);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) refresh(); });
})();
