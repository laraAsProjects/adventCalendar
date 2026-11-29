// Line-art theme: a snowy village drawn only with fine gold contours on white
// (house, Christmas tree, church, cottage, two street lanterns, moon, stars).
// The numbers sit in windows, doors, ornaments, lanterns, stars and the moon.
// See core.js for the theme API.
(() => {
  // Each building is drawn in scene.svg in its own coordinates (ground = y 0,
  // centre = x 0) inside <g transform="translate(..)" data-tall="translate(..)">.
  // These offsets MUST match those translate()s in scene.svg.
  const G = {
    house:    { wide: [150, 880],  tall: [175, 880] },
    lantern1: { wide: [320, 880],  tall: [365, 880] },
    tree:     { wide: [480, 880],  tall: [165, 1440] },
    church:   { wide: [770, 880],  tall: [510, 1440] },
    lantern2: { wide: [945, 880],  tall: [640, 1010] },
    cottage:  { wide: [1090, 880], tall: [545, 690] },
  };

  // Spots in building coordinates (g = building) or in absolute sky
  // coordinates (sky: wide position, tall: tall position).
  const local = [
    // house: round gable window, four windows, door
    { day: 13, g: "house", kind: "round", cx: 0, cy: -280, r: 28 },
    { day: 1, g: "house", kind: "window", x: -90, y: -200, w: 54, h: 60 },
    { day: 8, g: "house", kind: "window", x: 36, y: -200, w: 54, h: 60 },
    { day: 20, g: "house", kind: "window", x: -102, y: -108, w: 54, h: 60 },
    { day: 5, g: "house", kind: "window", x: 48, y: -108, w: 54, h: 60 },
    { day: 11, g: "house", kind: "door", x: -27, y: -106, w: 54, h: 106 },
    // Christmas tree: the star on top is the 24th, three baubles
    { day: 24, g: "tree", kind: "star", cx: 0, cy: -472, r: 40, big: true },
    { day: 15, g: "tree", kind: "ornament", cx: -4, cy: -345, r: 27 },
    { day: 7, g: "tree", kind: "ornament", cx: 42, cy: -232, r: 28 },
    { day: 22, g: "tree", kind: "ornament", cx: -52, cy: -118, r: 29 },
    // church: rose window, two arched windows, door
    { day: 18, g: "church", kind: "rose", cx: 0, cy: -440, r: 34 },
    { day: 10, g: "church", kind: "arch", x: -106, y: -212, w: 52, h: 100 },
    { day: 16, g: "church", kind: "arch", x: 54, y: -212, w: 52, h: 100 },
    { day: 3, g: "church", kind: "door", x: -38, y: -140, w: 76, h: 140 },
    // cottage: gable window, window, door
    { day: 2, g: "cottage", kind: "round", cx: 0, cy: -192, r: 26 },
    { day: 19, g: "cottage", kind: "window", x: -74, y: -122, w: 52, h: 58 },
    { day: 6, g: "cottage", kind: "door", x: 12, y: -104, w: 52, h: 104 },
    // street lanterns
    { day: 9, g: "lantern1", kind: "lantern", x: -26, y: -302, w: 52, h: 66 },
    { day: 21, g: "lantern2", kind: "lantern", x: -26, y: -302, w: 52, h: 66 },
    // sky
    { day: 12, kind: "moon", r: 64, sky: [1045, 175], tall: [455, 135] },
    { day: 4, kind: "star", r: 30, sky: [110, 190], tall: [95, 150] },
    { day: 14, kind: "star", r: 30, sky: [330, 330], tall: [290, 300] },
    { day: 17, kind: "star", r: 30, sky: [605, 150], tall: [110, 440] },
    { day: 23, kind: "star", r: 30, sky: [905, 380], tall: [640, 330] },
  ];

  const shift = (s, [dx, dy]) => (s.r ? { cx: s.cx + dx, cy: s.cy + dy } : { x: s.x + dx, y: s.y + dy });
  const spots = local.map((s) => {
    if (s.sky) {
      const { sky, tall, ...rest } = s;
      return { ...rest, cx: sky[0], cy: sky[1], tall: { cx: tall[0], cy: tall[1], decor: false } };
    }
    const g = G[s.g];
    return { ...s, ...shift(s, g.wide), tall: { ...shift(s, g.tall), decor: false } };
  });

  // Crescent moon: lit disc minus a cut-out disc. The number sits in the
  // thick part, at (cx, cy).
  function moonPath(cx, cy, r) {
    const k = r / 70, f = (n) => n.toFixed(1);
    const ax = cx + 40.3 * k, ay = cy - 70 * k, bx = cx + 103.1 * k, by = cy + 30.4 * k;
    return `M${f(ax)} ${f(ay)} A${f(70 * k)} ${f(70 * k)} 0 1 0 ${f(bx)} ${f(by)} A${f(60 * k)} ${f(60 * k)} 0 0 1 ${f(ax)} ${f(ay)}Z`;
  }
  const archPath = (x, y, w, h) => `M${x} ${y + h}V${y + w / 2}A${w / 2} ${w / 2} 0 0 1 ${x + w} ${y + w / 2}V${y + h}Z`;
  const lanternPath = (x, y, w, h) => `M${x + 6} ${y}H${x + w - 6}L${x + w} ${y + h - 10}L${x + w - 8} ${y + h}H${x + 8}L${x} ${y + h - 10}Z`;

  window.THEME = {
    // Opened days just glow warm and light (no photo in the window).
    peek: false,
    layouts: {
      wide: { viewBox: "0 0 1200 1000" },
      // Upright phones: the village climbs a hill, the sky with moon and
      // stars fills the top.
      tall: { viewBox: "0 0 700 1560", minRatio: 1.3 },
    },

    spots,

    outline,
    drawClosed,
    drawPeek,
    numberSize,
    init,
  };

  function outline(s, attrs, parent, h) {
    const { el } = h;
    switch (s.kind) {
      case "star": return el("polygon", { points: h.starPoints(s.cx, s.cy, s.r, 0.52), ...attrs }, parent);
      case "moon": return el("path", { d: moonPath(s.cx, s.cy, s.r), ...attrs }, parent);
      case "arch":
      case "door": return el("path", { d: archPath(s.x, s.y, s.w, s.h), ...attrs }, parent);
      case "lantern": return el("path", { d: lanternPath(s.x, s.y, s.w, s.h), ...attrs }, parent);
      case "window": return el("rect", { x: s.x, y: s.y, width: s.w, height: s.h, rx: 2, ...attrs }, parent);
      default: return el("circle", { cx: s.cx, cy: s.cy, r: s.r, ...attrs }, parent);
    }
  }

  // Bits around the shape that stay visible when the photo peeks through.
  function frameBits(s, g, h) {
    const { el } = h;
    // invisible, bigger tap area for the thin shapes (moon, stars)
    if (s.kind === "moon") el("circle", { cx: s.cx + (s.r / 70) * 40, cy: s.cy, r: s.r, class: "hit" }, g);
    if (s.kind === "star") el("circle", { cx: s.cx, cy: s.cy, r: s.r * 1.15, class: "hit" }, g);
    if (s.kind === "ornament") {
      el("path", { d: `M${s.cx} ${s.cy - s.r - 6} q-6 -9 0 -12 q6 3 0 12`, class: "fine" }, g);
      el("rect", { x: s.cx - 6, y: s.cy - s.r - 6, width: 12, height: 7, rx: 2, class: "line paper" }, g);
    } else if (s.kind === "lantern") {
      const cx = s.x + s.w / 2;
      el("path", { d: `M${s.x - 4} ${s.y}L${cx} ${s.y - 20}L${s.x + s.w + 4} ${s.y}Z`, class: "line paper" }, g);
      el("circle", { cx, cy: s.y - 25, r: 4, class: "line paper" }, g);
      el("path", { d: `M${s.x + 4} ${s.y + s.h + 4}H${s.x + s.w - 4}`, class: "line" }, g);
    } else if (s.kind === "window") {
      el("path", { d: `M${s.x - 6} ${s.y + s.h + 4}H${s.x + s.w + 6}`, class: "line" }, g);
    }
  }

  function drawClosed(s, g, h) {
    const { el } = h;
    const [cx, cy] = h.center(s);
    frameBits(s, g, h);
    outline(s, { class: "pane line" }, g, h);
    switch (s.kind) {
      case "window":
        el("rect", { x: s.x + 5, y: s.y + 5, width: s.w - 10, height: s.h - 10, rx: 1, class: "fine" }, g);
        break;
      case "arch":
      case "door":
        el("path", { d: archPath(s.x + 6, s.y + 6, s.w - 12, s.h - 6), class: "fine" }, g);
        if (s.kind === "door") el("circle", { cx: s.x + s.w - 13, cy: s.y + s.h * 0.62, r: 2.6, class: "line" }, g);
        break;
      case "round":
        el("circle", { cx, cy, r: s.r - 6, class: "fine" }, g);
        break;
      case "rose":
        el("circle", { cx, cy, r: s.r - 6, class: "fine" }, g);
        for (let i = 0; i < 12; i++) {
          const a = (i * Math.PI) / 6, c = Math.cos(a), d = Math.sin(a);
          el("line", { x1: cx + c * (s.r - 6), y1: cy + d * (s.r - 6), x2: cx + c * (s.r - 12), y2: cy + d * (s.r - 12), class: "fine" }, g);
        }
        break;
      case "ornament":
        el("circle", { cx, cy, r: s.r - 5, class: "fine" }, g);
        break;
      case "lantern":
        el("path", { d: lanternPath(s.x + 6, s.y + 6, s.w - 12, s.h - 12), class: "fine" }, g);
        break;
      case "star":
        el("polygon", { points: h.starPoints(cx, cy, s.r * 0.72, 0.52), class: "fine" }, g);
        if (s.big) {
          for (let i = 0; i < 8; i++) {
            const a = (i * Math.PI) / 4 + Math.PI / 8, c = Math.cos(a), d = Math.sin(a);
            el("line", { x1: cx + c * s.r * 1.35, y1: cy + d * s.r * 1.35, x2: cx + c * s.r * 1.7, y2: cy + d * s.r * 1.7, class: "fine ray" }, g);
          }
        }
        break;
      case "moon": {
        const k = s.r / 70;
        const f = (n) => n.toFixed(1);
        el("path", { d: `M${f(cx + 18.8 * k)} ${f(cy - 58.3 * k)}A${f(62 * k)} ${f(62 * k)} 0 1 0 ${f(cx + 87.5 * k)} ${f(cy + 39.9 * k)}`, class: "fine" }, g);
        break;
      }
    }
  }

  function drawPeek(s, g, h) {
    const { el } = h;
    frameBits(s, g, h);
    const clip = el("clipPath", { id: `clip${s.day}` }, g);
    outline(s, {}, clip, h);
    let [cx, cy] = h.center(s);
    let size = s.r ? s.r * 2.7 : Math.max(s.w, s.h) + 4;
    if (s.kind === "moon") { cx += (s.r / 70) * 38; size = s.r * 2.4; }
    const img = el("image", { x: cx - size / 2, y: cy - size / 2, width: size, height: size, preserveAspectRatio: "xMidYMid slice", "clip-path": `url(#clip${s.day})` }, g);
    const testDate = new URLSearchParams(location.search).get("testDate"); // same photo URL as core.js
    img.setAttribute("href", `/${document.body.dataset.id}/day/${s.day}${testDate ? "?testDate=" + encodeURIComponent(testDate) : ""}`);
    outline(s, { fill: "none", class: "peek-frame" }, g, h);
  }

  function numberSize(s) {
    if (s.kind === "star") return s.big ? 34 : 27;
    if (s.kind === "moon") return s.r * 0.6;
    const m = s.r ? s.r * 1.9 : Math.min(s.w, s.h);
    return Math.max(20, Math.min(40, m * 0.62));
  }

  // Fine sparkles and dots over the whole sky (beyond the edges too).
  function init(h) {
    const sky = document.getElementById("sparkles");
    if (!sky || sky.childElementCount) return;
    let seed = 11;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 230; i++) {
      const x = Math.round(-1400 + rnd() * 4000), y = Math.round(-2600 + rnd() * 3400);
      const delay = `animation-delay:${(rnd() * 6).toFixed(1)}s`;
      if (rnd() < 0.22) {
        const r = Math.round(5 + rnd() * 6), c = `${x} ${y}`; // four-pointed sparkle
        h.el("path", { d: `M${x} ${y - r}Q${c} ${x + r} ${y}Q${c} ${x} ${y + r}Q${c} ${x - r} ${y}Q${c} ${x} ${y - r}Z`, class: "spark twinkle", style: delay }, sky);
      } else {
        h.el("circle", { cx: x, cy: y, r: (0.9 + rnd() * 1.6).toFixed(1), class: rnd() < 0.3 ? "dot twinkle" : "dot", style: delay }, sky);
      }
    }
  }
})();
