// Classic theme: red wooden house in a snowy night, numbers in windows,
// doors, ornaments, presents, stars and the moon. See core.js for the API.
window.THEME = {
  layouts: {
    wide: { viewBox: "0 0 1000 1200" },
    // Phones upright: more sky on top; the stars, the moon and four
    // numbers (as hanging baubles) move up into it.
    tall: { viewBox: "0 -700 1000 1900", minRatio: 1.3 },
  },

  spots: [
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
    { day: 2, kind: "present", x: 255, y: 1030, w: 92, h: 82, color: "#c8323c", ribbon: "#f2c84b",
      tall: { kind: "ornament", cx: 110, cy: -560, r: 38, color: "#c8323c", hanging: true, x: undefined, y: undefined, w: undefined, h: undefined } },
    { day: 16, kind: "present", x: 368, y: 1052, w: 72, h: 62, color: "#2f7a4f", ribbon: "#f4f4f4",
      tall: { kind: "ornament", cx: 360, cy: -610, r: 36, color: "#2f7a4f", hanging: true, x: undefined, y: undefined, w: undefined, h: undefined } },
    { day: 12, kind: "sled", x: 515, y: 1086, w: 135, h: 36,
      tall: { kind: "ornament", cx: 590, cy: -520, r: 36, color: "#3a78c9", hanging: true, x: undefined, y: undefined, w: undefined, h: undefined } },
    { day: 9, kind: "mailbox", x: 812, y: 998, w: 78, h: 52,
      tall: { kind: "ornament", cx: 925, cy: -260, r: 34, color: "#e0a526", hanging: true, x: undefined, y: undefined, w: undefined, h: undefined } },
    { day: 21, kind: "star", cx: 180, cy: 150, r: 36, tall: { cx: 170, cy: -250, decor: false } },
    { day: 4, kind: "star", cx: 430, cy: 235, r: 30, tall: { cx: 330, cy: 60, decor: false } },
    { day: 14, kind: "star", cx: 645, cy: 105, r: 28, tall: { cx: 600, cy: -200, decor: false } },
    { day: 18, kind: "moon", cx: 820, cy: 170, r: 58, tall: { cx: 790, cy: -470, r: 62, decor: false } },
  ],

  outline(s, attrs, parent, h) {
    if (s.kind === "star") return h.el("polygon", { points: h.starPoints(s.cx, s.cy, s.r), ...attrs }, parent);
    if (s.r) return h.el("circle", { cx: s.cx, cy: s.cy, r: s.r, ...attrs }, parent);
    const rx = s.kind === "door" ? Math.min(s.w / 2, 30) : s.kind === "mailbox" ? 22 : 4;
    return h.el("rect", { x: s.x, y: s.y, width: s.w, height: s.h, rx, ...attrs }, parent);
  },

  drawClosed(s, g, h) {
    const { el } = h;
    const o = (attrs) => this.outline(s, attrs, g, h);
    const [cx, cy] = h.center(s);
    switch (s.kind) {
      case "window": {
        o({ fill: "#ffcf6b" });
        const half = s.w / 2;
        el("rect", { x: s.x + 3, y: s.y + 3, width: half - 4, height: s.h - 6, fill: "#7a4a30", rx: 2 }, g);
        el("rect", { x: s.x + half + 1, y: s.y + 3, width: half - 4, height: s.h - 6, fill: "#7a4a30", rx: 2 }, g);
        el("rect", { x: s.x - 6, y: s.y + s.h - 2, width: s.w + 12, height: 9, rx: 4, fill: "#fbfdff" }, g);
        el("rect", { x: s.x, y: s.y, width: s.w, height: s.h, rx: 4, fill: "none", stroke: "#3a2418", "stroke-width": 5 }, g);
        break;
      }
      case "door":
        o({ fill: "#5e3a26", stroke: "#3a2418", "stroke-width": 5 });
        el("circle", { cx: s.x + s.w - 13, cy: s.y + s.h * 0.6, r: 4, fill: "#e8c15a" }, g);
        break;
      case "attic":
        o({ fill: "#7a4a30", stroke: "#3a2418", "stroke-width": 6 });
        break;
      case "chimney":
        o({ fill: "#8a4a36", stroke: "#5e2c20", "stroke-width": 3 });
        break;
      case "ornament": {
        const top = s.hanging ? -3000 : s.cy - s.r - 10;
        el("line", { x1: s.cx, y1: top, x2: s.cx, y2: s.cy - s.r, stroke: "#d9e2f0", "stroke-width": 2, opacity: s.hanging ? 0.6 : 1 }, g);
        el("rect", { x: s.cx - 6, y: s.cy - s.r - 4, width: 12, height: 7, rx: 2, fill: "#c9b37a" }, g);
        o({ fill: s.color });
        el("ellipse", { cx: s.cx - s.r * 0.35, cy: s.cy - s.r * 0.4, rx: s.r * 0.25, ry: s.r * 0.15, fill: "#fff", opacity: 0.45 }, g);
        break;
      }
      case "belly":
        o({ fill: "#eef3fa", stroke: "#c9d6e6", "stroke-width": 3 });
        break;
      case "present":
        o({ fill: s.color });
        el("rect", { x: cx - 7, y: s.y, width: 14, height: s.h, fill: s.ribbon }, g);
        el("path", { d: `M${cx} ${s.y} q-22 -22 -26 -4 q6 8 26 4 q22 -22 26 -4 q-6 8 -26 4`, fill: "none", stroke: s.ribbon, "stroke-width": 6 }, g);
        break;
      case "sled":
        o({ fill: "#b3402f", stroke: "#7a2a1f", "stroke-width": 3 });
        break;
      case "mailbox":
        o({ fill: "#2f6db5", stroke: "#204d82", "stroke-width": 3 });
        el("rect", { x: s.x + s.w - 6, y: s.y - 14, width: 6, height: 24, fill: "#d43c3c" }, g);
        break;
      case "star":
        o({ fill: "#ffd34d", stroke: "#ffefa8", "stroke-width": 3 });
        break;
      case "moon":
        o({ fill: "#fff3c4" });
        el("circle", { cx: s.cx - 22, cy: s.cy - 16, r: 9, fill: "#eadfae" }, g);
        el("circle", { cx: s.cx + 20, cy: s.cy + 22, r: 6, fill: "#eadfae" }, g);
        break;
    }
  },

  drawPeek(s, g, h) {
    if (s.kind === "ornament") h.el("line", { x1: s.cx, y1: s.hanging ? -3000 : s.cy - s.r - 10, x2: s.cx, y2: s.cy - s.r, stroke: "#d9e2f0", "stroke-width": 2, opacity: s.hanging ? 0.6 : 1 }, g);
    h.defaultPeek(s, g);
  },

  // Twinkling background stars over the whole sky.
  init(h) {
    const sky = document.getElementById("sky-stars");
    if (!sky || sky.childElementCount) return;
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 320; i++) {
      const x = -1500 + rnd() * 4000, y = -3000 + rnd() * 3700;
      h.el("circle", { cx: x.toFixed(0), cy: y.toFixed(0), r: (0.8 + rnd() * 2).toFixed(1), class: rnd() < 0.3 ? "twinkle" : "", style: `animation-delay:${(rnd() * 4).toFixed(1)}s` }, sky);
    }
  },
};
