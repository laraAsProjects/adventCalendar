// Nordic theme: paper-cut winter night by a fjord. Numbers in cabin windows
// and doors, lanterns, a boat, a reindeer, a snow lantern, stars, paper
// rosettes in the aurora and the moon; 24 is the big Nordic star.
// See core.js for the API.
(() => {
  window.THEME = {
    peek: false, // opened days just stay lit (Lara, 2026-11-28)
    layouts: {
      wide: { viewBox: "0 0 1200 1000" },
      // Phones upright: a narrower, much taller view; all sky numbers move
      // up and spread over the whole sky.
      tall: { viewBox: "230 -650 740 1650", minRatio: 1.3 },
    },

    spots: [
      // cabins
      { day: 7, kind: "window", x: 393, y: 680, w: 52, h: 56 },
      { day: 15, kind: "door", x: 457, y: 690, w: 52, h: 90 },
      { day: 19, kind: "round", cx: 670, cy: 520, r: 32 },
      { day: 3, kind: "window", x: 582, y: 590, w: 58, h: 64 },
      { day: 12, kind: "window", x: 700, y: 590, w: 58, h: 64 },
      { day: 8, kind: "door", x: 638, y: 674, w: 64, h: 106 },
      { day: 1, kind: "window", x: 834, y: 650, w: 52, h: 58 },
      { day: 10, kind: "window", x: 896, y: 650, w: 52, h: 58 },
      // by the water and in the snow
      { day: 17, kind: "boat", x: 140, y: 644, w: 125, h: 50, tall: { x: 262, y: 660, w: 104, decor: false } },
      { day: 4, kind: "lantern", x: 286, y: 680, w: 48, h: 58, base: 760, tall: { x: 262, y: 790, w: 50, h: 60, base: 905, decor: false } },
      { day: 13, kind: "lantern", x: 530, y: 800, w: 50, h: 60, base: 930 },
      { day: 22, kind: "snowlantern", cx: 735, cy: 890, r: 34 },
      { day: 6, kind: "reindeer", cx: 925, cy: 862, r: 32, tall: { cx: 880, cy: 880, decor: false } },
      { day: 20, kind: "lantern", x: 1060, y: 790, w: 50, h: 60, base: 930, tall: { x: 395, y: 845, decor: false } },
      // sky
      { day: 24, kind: "bigstar", cx: 600, cy: 125, r: 46, tall: { cx: 600, cy: -520, r: 56, decor: false } },
      { day: 18, kind: "moon", cx: 1080, cy: 130, r: 52, tall: { cx: 880, cy: -570, r: 50, decor: false } },
      { day: 11, kind: "star", cx: 150, cy: 115, r: 30, tall: { cx: 320, cy: -560, r: 34, decor: false } },
      { day: 5, kind: "star", cx: 400, cy: 215, r: 28, tall: { cx: 830, cy: -330, r: 32, decor: false } },
      { day: 2, kind: "star", cx: 830, cy: 85, r: 28, tall: { cx: 300, cy: -200, r: 32, decor: false } },
      { day: 23, kind: "star", cx: 1000, cy: 270, r: 26, tall: { cx: 500, cy: -20, r: 32, decor: false } },
      { day: 9, kind: "rosette", cx: 260, cy: 270, r: 32, tall: { cx: 440, cy: -360, r: 36, decor: false } },
      { day: 16, kind: "rosette", cx: 760, cy: 230, r: 32, tall: { cx: 660, cy: -230, r: 36, decor: false } },
      { day: 14, kind: "rosette", cx: 470, cy: 70, r: 30, tall: { cx: 880, cy: -80, r: 36, decor: false } },
      { day: 21, kind: "rosette", cx: 1110, cy: 330, r: 30, tall: { cx: 740, cy: 90, r: 36, decor: false } },
    ],

    outline(s, attrs, parent, h) {
      const { el } = h;
      switch (s.kind) {
        case "star": return el("polygon", { points: h.starPoints(s.cx, s.cy, s.r, 0.55, 8), ...attrs }, parent);
        case "bigstar": return el("polygon", { points: h.starPoints(s.cx, s.cy, s.r, 0.5, 8), ...attrs }, parent);
        case "door": {
          const { x, y, w, h: hh } = s, r = w / 2;
          return el("path", { d: `M${x},${y + hh} V${y + r} A${r},${r} 0 0 1 ${x + w},${y + r} V${y + hh} Z`, ...attrs }, parent);
        }
        case "boat": {
          const { x, y, w, h: hh } = s;
          return el("path", { d: `M${x - 10},${y} H${x + w + 10} Q${x + w - 6},${y + hh} ${x + w - 26},${y + hh} H${x + 26} Q${x + 6},${y + hh} ${x - 10},${y} Z`, ...attrs }, parent);
        }
        case "window": case "lantern":
          return el("rect", { x: s.x, y: s.y, width: s.w, height: s.h, rx: s.kind === "lantern" ? 8 : 3, ...attrs }, parent);
        default:
          return el("circle", { cx: s.cx, cy: s.cy, r: s.r, ...attrs }, parent);
      }
    },

    drawClosed(s, g, h) {
      const { el } = h;
      const o = (attrs) => this.outline(s, attrs, g, h);
      g.classList.add(`k-${s.kind}`);
      const [cx, cy] = h.center(s);
      switch (s.kind) {
        case "window": {
          el("circle", { cx, cy, r: s.w * 1.1, fill: "url(#warm)", class: "halo" }, g);
          el("rect", { x: s.x - 5, y: s.y - 5, width: s.w + 10, height: s.h + 10, rx: 4, fill: "#e8eeec" }, g);
          o({ class: "pane" });
          el("path", { d: `M${s.x} ${s.y + s.h * 0.3} H${s.x + s.w}`, stroke: "#e8eeec", "stroke-width": 3, class: "mullion" }, g);
          el("rect", { x: s.x - 9, y: s.y + s.h + 3, width: s.w + 18, height: 7, rx: 3, fill: "#f4f8f6" }, g);
          break;
        }
        case "door":
          el("circle", { cx, cy: s.y + s.h, r: s.w * 1.2, fill: "url(#warm)", class: "halo" }, g);
          this.outline({ ...s, x: s.x - 5, y: s.y - 5, w: s.w + 10, h: s.h + 5 }, { fill: "#e8eeec" }, g, h);
          o({ class: "pane" });
          break;
        case "round":
          el("circle", { cx, cy, r: s.r * 1.8, fill: "url(#warm)", class: "halo" }, g);
          el("circle", { cx, cy, r: s.r + 5, fill: "#e8eeec" }, g);
          o({ class: "pane" });
          break;
        case "lantern": {
          el("rect", { x: cx - 3, y: s.y + s.h, width: 6, height: s.base - s.y - s.h, fill: "#1a2226" }, g);
          el("circle", { cx, cy, r: s.w * 1.3, fill: "url(#warm)", class: "halo" }, g);
          el("path", { d: `M${s.x - 6},${s.y + 2} L${cx},${s.y - 20} L${s.x + s.w + 6},${s.y + 2} Z`, fill: "#1a2226" }, g);
          el("circle", { cx, cy: s.y - 24, r: 5, fill: "none", stroke: "#1a2226", "stroke-width": 3 }, g);
          o({ class: "pane", stroke: "#1a2226", "stroke-width": 5 });
          el("rect", { x: s.x - 4, y: s.y + s.h - 2, width: s.w + 8, height: 8, rx: 2, fill: "#1a2226" }, g);
          break;
        }
        case "boat": {
          const { x, y, w } = s;
          el("path", { d: `M${x + w * 0.42},${y} V${y - 70} L${x + w * 0.42 + 44},${y - 8} Z`, fill: "#d9e3e1" }, g);
          el("line", { x1: x + w * 0.42, y1: y, x2: x + w * 0.42, y2: y - 76, stroke: "#1a2226", "stroke-width": 4 }, g);
          o({ fill: "#7a3b36" });
          el("path", { d: `M${x - 4},${y + 6} H${x + w + 4}`, stroke: "#e8eeec", "stroke-width": 4 }, g);
          el("path", { d: `M${x + 10},${y + s.h + 10} H${x + w - 10} M${x + 30},${y + s.h + 20} H${x + w - 30}`, stroke: "#5f8f98", "stroke-width": 2, opacity: 0.6 }, g);
          break;
        }
        case "snowlantern": {
          el("circle", { cx, cy, r: s.r * 2, fill: "url(#warm)", class: "halo" }, g);
          // a cone of snowballs around the light
          const balls = [];
          for (let row = 0; row < 4; row++) {
            const n = 5 - row, rr = 13 - row, y = cy + s.r + 6 - row * 24;
            for (let i = 0; i < n; i++) balls.push([cx + (i - (n - 1) / 2) * (s.r * 0.85 - row * 3), y, rr]);
          }
          balls.push([cx, cy - s.r - 14, 11]);
          for (const [bx, by, br] of balls) el("circle", { cx: bx, cy: by, r: br, fill: "#eef3f1", stroke: "#b9cbcb", "stroke-width": 2 }, g);
          o({ class: "pane", opacity: 0.92 });
          break;
        }
        case "reindeer": {
          const R = s.r;
          const d = `M${cx - R * 1.9},${cy - R * 0.4} Q${cx - R * 2.2},${cy + R * 0.5} ${cx - R * 1.6},${cy + R * 0.8}
            L${cx - R * 1.7},${cy + R * 2} H${cx - R * 1.4} L${cx - R * 1.1},${cy + R * 0.95}
            L${cx - R * 0.8},${cy + R * 2} H${cx - R * 0.5} L${cx - R * 0.5},${cy + R}
            L${cx + R * 0.7},${cy + R} L${cx + R * 0.8},${cy + R * 2} H${cx + R * 1.1} L${cx + R * 1.2},${cy + R * 0.9}
            L${cx + R * 1.5},${cy + R * 2} H${cx + R * 1.8} L${cx + R * 1.6},${cy + R * 0.5}
            Q${cx + R * 1.9},${cy - R * 0.4} ${cx + R * 2},${cy - R * 1.2}
            L${cx + R * 2.3},${cy - R * 1.5} L${cx + R * 2.9},${cy - R * 1.2} L${cx + R * 2.8},${cy - R * 1.6} L${cx + R * 2.3},${cy - R * 2.1}
            Q${cx + R * 1.9},${cy - R * 1.9} ${cx + R * 1.5},${cy - R * 1} Q${cx},${cy - R * 0.8} ${cx - R * 1.9},${cy - R * 0.4} Z`;
          el("path", { d, fill: "#1d3a40" }, g);
          el("path", { d: `M${cx + R * 2.3},${cy - R * 2.05} q-6 -30 -28 -46 m14 22 q-14 -2 -24 -14 m24 6 q10 -18 4 -36 M${cx + R * 2.55},${cy - R * 1.9} q12 -26 4 -52 m-2 22 q14 -6 20 -22 m-22 0 q-10 -10 -8 -24`, stroke: "#1d3a40", "stroke-width": 5, fill: "none", "stroke-linecap": "round" }, g);
          o({ class: "rug" });
          el("circle", { cx, cy, r: R - 5, fill: "none", stroke: "#e8eeec", "stroke-width": 2, "stroke-dasharray": "6 5" }, g);
          break;
        }
        case "star":
          o({ class: "pane star-fill" });
          break;
        case "bigstar":
          el("circle", { cx, cy, r: s.r * 2.6, fill: "url(#warm)", class: "halo" }, g);
          el("line", { x1: cx, y1: -3000, x2: cx, y2: cy - s.r * 1.2, stroke: "#c8d6d4", "stroke-width": 1.5, opacity: 0.5 }, g);
          o({ class: "pane star-fill" });
          el("polygon", { points: h.starPoints(cx, cy, s.r * 0.72, 0.5, 8), fill: "none", stroke: "#fff3d6", "stroke-width": 2, opacity: 0.7 }, g);
          break;
        case "moon":
          o({ class: "moon-face" });
          el("circle", { cx: cx + s.r * 0.35, cy: cy - s.r * 0.15, r: s.r * 0.9, class: "moon-shade" }, g);
          break;
        case "rosette":
          // paper snowflake medallion: scalloped outer ring, plain centre
          o({ fill: "transparent" });
          el("polygon", { points: h.starPoints(cx, cy, s.r * 0.86, 0.8, 12), class: "petals" }, g);
          el("circle", { cx, cy, r: s.r * 0.8, class: "rose" }, g);
          el("circle", { cx, cy, r: s.r * 0.8 - 5, fill: "none", stroke: "#e6f7ee", "stroke-width": 1.5, "stroke-dasharray": "3 4", opacity: 0.7 }, g);
          break;
      }
    },

    drawPeek(s, g, h) {
      if (s.kind === "lantern") h.el("rect", { x: s.x + s.w / 2 - 3, y: s.y + s.h, width: 6, height: s.base - s.y - s.h, fill: "#1a2226" }, g);
      h.defaultPeek(s, g);
    },

    numberSize(s) {
      const m = s.r ? s.r * 1.9 : Math.min(s.w, s.h);
      return Math.max(20, Math.min(48, m * 0.6));
    },

    // Small background stars over the whole sky.
    init(h) {
      const sky = document.getElementById("sky-stars");
      if (!sky || sky.childElementCount) return;
      let seed = 3;
      const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      for (let i = 0; i < 360; i++) {
        const x = -1500 + rnd() * 4200, y = -2400 + rnd() * 3000;
        h.el("circle", { cx: x.toFixed(0), cy: y.toFixed(0), r: (0.6 + rnd() * 1.6).toFixed(1), class: rnd() < 0.25 ? "twinkle" : "", style: `animation-delay:${(rnd() * 6).toFixed(1)}s` }, sky);
      }
    },
  };
})();
