// Generates public/themes/nordic/scene.svg: a moonlit Lofoten fjord at night
// (soft layered silhouettes, steep snowy peaks, rorbu cabins on stilts,
// natural snowy firs, soft northern lights). Run: node scripts/gen-nordic-scene.js
// Coordinates: wide x 0-1200, ground at the bottom (y 1000); the tall layout
// adds sky up to y -650 (see theme.js). Everything runs far past the edges.
const fs = require("fs");
const OUT = require("path").join(__dirname, "..", "public", "themes", "nordic", "scene.svg");
let seed = 11;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const f = (n) => Math.round(n * 10) / 10;
const P = (pts) => pts.map(([x, y]) => `${f(x)},${f(y)}`).join(" L");

// ---------- natural fir: drooping, irregular branches with snow ----------
function fir(x, base, h, w, detail = 11) {
  const top = base - h, tiers = Math.max(6, Math.round(h / detail));
  let body = "", snow = "";
  body += `M${f(x - 1.5)},${f(top + 6)} L${f(x)},${f(top)} L${f(x + 1.5)},${f(top + 6)} L${f(x + w * 0.04)},${f(base)} L${f(x - w * 0.04)},${f(base)} Z `;
  for (let i = 0; i < tiers; i++) {
    const t = (i + 0.6) / tiers;                       // 0 top .. 1 bottom
    const y = top + h * 0.04 + t * h * 0.86 + (rnd() - 0.5) * (h / tiers) * 0.9;
    for (const side of [-1, 1]) {
      if (rnd() < 0.08 && i > 2) continue;              // a gap now and then
      const L = (w / 2) * (0.18 + 0.82 * Math.pow(t, 0.85)) * (0.6 + rnd() * 0.6);
      const droop = L * (0.28 + rnd() * 0.18), th = Math.max(3, (h / tiers) * (1.1 + rnd() * 0.5));
      const tx = x + side * L, ty = y + droop;
      // upper edge (curved), tip, lower edge with small needle notches back to the trunk
      let d = `M${f(x)},${f(y)} Q${f(x + side * L * 0.55)},${f(y - th * 0.15)} ${f(tx)},${f(ty)}`;
      const n = 4;
      for (let k = 1; k <= n; k++) {
        const u = k / n;
        const lx = tx + (x - tx) * u, ly = ty + th * 0.55 + (y + th - ty - th * 0.55) * u;
        d += ` L${f(lx + side * 3)},${f(ly + (k % 2 ? 3 : -2))}`;
      }
      body += d + " Z ";
      if (rnd() < 0.5) {
        // a lump of snow on the outer half of the branch
        const s0 = L * (0.15 + rnd() * 0.3), s1 = Math.min(L * 0.95, s0 + L * (0.3 + rnd() * 0.4));
        const y0 = y + droop * (s0 / L) * 0.8 - 1, y1 = y + droop * (s1 / L) * 0.9 - 1, bump = th * (0.35 + rnd() * 0.4);
        snow += `M${f(x + side * s0)},${f(y0)} Q${f(x + side * (s0 + s1) / 2)},${f((y0 + y1) / 2 - bump)} ${f(x + side * s1)},${f(y1)} Q${f(x + side * (s0 + s1) / 2)},${f((y0 + y1) / 2 + th * 0.15)} ${f(x + side * s0)},${f(y0)} Z `;
      }
    }
  }
  return { body, snow };
}
function forest(list, detail) {
  let body = "", snow = "";
  for (const [x, base, h, w] of list) { const t = fir(x, base, h, w, detail); body += t.body; snow += t.snow; }
  return { body, snow };
}
function row(x0, x1, base, hMin, hMax, gap, jitterY = 0, wk = 0.5) {
  const l = [];
  for (let x = x0; x < x1; x += gap * (0.6 + rnd() * 0.8)) { const h = hMin + rnd() * (hMax - hMin); l.push([x, base + rnd() * jitterY, h, h * wk * (0.85 + rnd() * 0.3)]); }
  return l;
}

// ---------- mountains: jagged ridge by midpoint displacement ----------
function ridgePts(keys, rough) {
  let pts = keys.map((p) => [...p]);
  for (let lvl = 0; lvl < 5; lvl++) {
    const next = [pts[0]];
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1], [bx, by] = pts[i];
      const len = Math.hypot(bx - ax, by - ay);
      next.push([(ax + bx) / 2 + (rnd() - 0.5) * len * 0.12, (ay + by) / 2 + (rnd() - 0.5) * len * rough], pts[i]);
    }
    pts = next;
  }
  return pts;
}
function mountain(id, keys, base, c) {
  const pts = ridgePts(keys, c.rough);
  const outline = `M-3000,${base} L${P(pts)} L4200,${base} L4200,${base + 400} L-3000,${base + 400} Z`;
  // Faces: from every summit a jagged spur runs down to the fjord. The slope left
  // of it (away from the moon) is in shadow, so each peak reads as a 3D form.
  // Exposed dark rock follows the spur crest; faint snow gullies streak the shadow.
  const W = 4, maxI = [], minI = [];
  for (let i = W; i < pts.length - W; i++) {
    const win = pts.slice(i - W, i + W + 1).map((p) => p[1]);
    if (pts[i][1] === Math.min(...win)) maxI.push(i);
    if (pts[i][1] === Math.max(...win)) minI.push(i);
  }
  let shade = "", rock = "", gully = "";
  for (const m of maxI) {
    const l = [...minI].reverse().find((i) => i < m) ?? Math.max(0, m - 8);
    const [px, py] = pts[m], hgt = base - py;
    const spur = [[px, py]];
    const lean = (rnd() - 0.25) * hgt * 0.35;
    for (let j = 1; j <= 8; j++) { const u = j / 8; spur.push([px + lean * u + (rnd() - 0.5) * 12, py + hgt * u]); }
    shade += `M${P(pts.slice(l, m + 1))} L${P(spur.slice(1))} L${f(pts[l][0] - 10)},${base} Z `;
    // rock along the crest of the spur (on its shadow side), for part of its length
    const k0 = Math.floor(rnd() * 2), k1 = Math.min(8, k0 + 2 + Math.floor(rnd() * 4));
    const seg = spur.slice(k0, k1 + 1);
    const wd = 5 + rnd() * 9;
    rock += `M${P(seg)} L${P(seg.slice().reverse().map(([x, y], j) => [x - wd * (0.4 + 0.6 * Math.sin((j / seg.length) * Math.PI)) - 2, y + 3]))} Z `;
    // gullies in the shadowed face
    for (let g = 0; g < 2; g++) {
      const off = 14 + rnd() * 40, u0 = 0.1 + rnd() * 0.2, u1 = u0 + 0.25 + rnd() * 0.35;
      const A = [px - off + lean * u0, py + hgt * u0], B = [px - off * 0.8 + lean * u1, py + hgt * u1];
      if (A[1] < pts[l][1] - 0 && rnd() < 0.3) continue;
      gully += `M${f(A[0] - 1.5)},${f(A[1])} L${f(A[0] + 1.5)},${f(A[1])} L${f(B[0] + 0.5)},${f(B[1])} L${f(B[0] - 0.5)},${f(B[1])} Z `;
    }
  }
  const lit = "";
  return `<clipPath id="${id}Clip"><path d="${outline}"/></clipPath>
  <g id="${id}" filter="url(#soft)">
    <path d="${outline}" fill="${c.body}"/>
    <g clip-path="url(#${id}Clip)">
      <path d="${shade}" fill="${c.shade}" opacity=".85"/>
      <path d="${rock}" fill="${c.rock}" opacity="${c.rockO}"/>
      <path d="${gully}" fill="${c.lit}" opacity=".35"/>
      <rect x="-3000" y="${base - c.haze}" width="7200" height="${c.haze}" fill="url(#haze)"/>
    </g>
  </g>`;
}

// ---------- northern lights: soft blurred curtains with faint rays ----------
function curtain(x0, x1, yBottom, amp, height, phase) {
  const n = 60, bot = [], top = [];
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n, t = (x - x0) / 260;
    const y = yBottom + Math.sin(t * 1.1 + phase) * amp + Math.sin(t * 0.43 + phase * 2) * amp * 0.7;
    bot.push([x, y]);
    top.push([x + Math.sin(t * 1.3 + phase) * 20, y - height * (0.9 + 0.1 * Math.sin(t * 0.8 + phase * 3))]);
  }
  return `M${P(bot)} L${P(top.reverse())} Z`;
}
const band = (cls, rot, cxy, d, fill) =>
  `<g transform="rotate(${rot} ${cxy})"><g class="${cls}"><path d="${d}" fill="${fill}"/><path d="${d}" fill="url(#rays)" mask="url(#aurMask)"/></g></g>`;
const auroraWide = `<g class="aurora only-wide" filter="url(#aurBlur)">
    ${band("a1", -7, "600 330", curtain(-1600, 2800, 330, 50, 300, 0.4), "url(#aurA)")}
    ${band("a2", 5, "600 250", curtain(-1600, 2800, 250, 60, 260, 2.1), "url(#aurB)")}
    ${band("a3", -3, "600 400", curtain(-1600, 2800, 420, 40, 220, 4.3), "url(#aurA)")}
  </g>`;
const auroraTall = `<g class="aurora only-tall" filter="url(#aurBlur)">
    ${band("a1", -16, "600 -260", curtain(-1600, 2800, -260, 70, 520, 0.9), "url(#aurA)")}
    ${band("a2", 12, "600 -480", curtain(-1600, 2800, -480, 60, 420, 2.7), "url(#aurB)")}
    ${band("a3", -6, "600 160", curtain(-1600, 2800, 200, 55, 380, 5.1), "url(#aurA)")}
  </g>`;

// ---------- rorbu: gable-end fisherman's cabin on stilts ----------
function rorbu({ x, y, w, h, peak, color, dark, stilt }) {
  const base = y + h, cx = x + w / 2, ex = 16;
  let s = `<g class="house">`;
  // stilts and cross braces into the water
  let st = "";
  for (let sx = x + 6; sx <= x + w - 6; sx += (w - 12) / 3) st += `M${f(sx - 3)},${base} h6 v${stilt} h-6 Z `;
  s += `<path d="${st}" fill="#23272b"/>`;
  s += `<path d="M${x + 6},${base + 6} L${x + w - 6},${base + stilt - 8} M${x + w - 6},${base + 6} L${x + 6},${base + stilt - 8}" stroke="#23272b" stroke-width="2.5" opacity=".8"/>`;
  s += `<rect x="${x - 4}" y="${base - 2}" width="${w + 8}" height="8" fill="#2c2b2b"/>`;
  // wall + gable, vertical cladding
  s += `<path d="M${x},${base} V${y} L${cx},${peak + 12} L${x + w},${y} V${base} Z" fill="${color}"/>`;
  let lines = "";
  for (let lx = x + 9; lx < x + w - 3; lx += 9) {
    const yTop = lx < cx ? y - (y - peak - 12) * ((lx - x) / (w / 2)) : y - (y - peak - 12) * ((x + w - lx) / (w / 2));
    lines += `M${lx},${f(yTop + 3)} V${base} `;
  }
  s += `<path d="${lines}" stroke="${dark}" stroke-width="1.5" opacity=".55"/>`;
  // moonlight from the right: a soft lighter wash on the right half
  s += `<path d="M${cx},${peak + 12} L${x + w},${y} V${base} H${cx} Z" fill="#fff" opacity=".06"/>`;
  // white corner boards and barge boards
  s += `<rect x="${x}" y="${y}" width="6" height="${h}" fill="#e9edf0"/><rect x="${x + w - 6}" y="${y}" width="6" height="${h}" fill="#e9edf0"/>`;
  s += `<path d="M${x - ex},${y + 8} L${cx},${peak} L${x + w + ex},${y + 8}" fill="none" stroke="#e9edf0" stroke-width="6" stroke-linejoin="round"/>`;
  // snow on the roof: a thick, soft cushion along both slopes
  s += `<path d="M${x - ex - 6},${y + 6} Q${x - ex + 10},${y - 6} ${f(x + w * 0.2)},${f(y - (y - peak) * 0.45 - 6)} L${cx},${peak - 12} L${f(x + w * 0.8)},${f(y - (y - peak) * 0.45 - 6)} Q${x + w + ex - 10},${y - 6} ${x + w + ex + 6},${y + 6} Q${x + w + ex},${y + 10} ${x + w + ex - 6},${y + 6} L${cx},${peak - 2} L${x - ex + 6},${y + 6} Q${x - ex},${y + 10} ${x - ex - 6},${y + 6} Z" fill="#eef3f7"/>`;
  s += `</g>`;
  return s;
}

// ---------- layers ----------
const farKeys = [[-1500, 520], [-1200, 360], [-900, 470], [-600, 330], [-350, 450], [-100, 350], [90, 410], [180, 360], [300, 470], [480, 340], [560, 380], [640, 300], [700, 390], [820, 450], [930, 360], [1050, 470], [1180, 400], [1300, 440], [1450, 320], [1700, 460], [2000, 340], [2300, 480], [2750, 400]];
const nearKeys = [[-1500, 560], [-1100, 420], [-800, 540], [-500, 450], [-200, 560], [30, 440], [150, 500], [250, 465], [380, 570], [520, 540], [700, 590], [900, 520], [1020, 450], [1120, 490], [1250, 570], [1500, 450], [1800, 560], [2100, 460], [2750, 560]];
seed = 21;
const far = mountain("mFar", farKeys, 620, { rough: 0.22, body: "#a3b7ca", lit: "#d0dce7", shade: "#7891ab", rock: "#566e88", rockO: 0.5, haze: 150 });
seed = 33;
const near = mountain("mNear", nearKeys, 625, { rough: 0.26, body: "#8aa2b9", lit: "#c9d6e3", shade: "#4b6681", rock: "#273a50", rockO: 0.7, haze: 90 });

seed = 5;
const farShore = { body: row(-900, 2200, 628, 12, 26, 9, 3, 0.4).map(([x, b, h, w]) => `M${f(x)},${f(b - h)} L${f(x + w / 2)},${f(b)} L${f(x - w / 2)},${f(b)} Z`).join(" "), snow: "" };
seed = 7;
const backTrees = forest([...row(560, 2200, 690, 70, 130, 30, 12, 0.5), ...row(-900, 60, 700, 80, 140, 34, 10, 0.5)], 17);
seed = 9;
const midTrees = forest([[995, 790, 150, 76], [1045, 800, 110, 56], [1110, 805, 175, 86], [1160, 800, 120, 60]]);
seed = 13;
const bigTrees = forest([[40, 965, 540, 250], [-120, 985, 640, 290], [-300, 995, 500, 240], [1185, 965, 540, 250], [1340, 990, 640, 290], [1510, 995, 520, 240], [1700, 995, 560, 260], [-480, 995, 560, 260]]);

const svg = `<!-- nordic theme: moonlit Lofoten fjord at night. GENERATED by scripts/gen-nordic-scene.js, edit that, not this file.
     Coordinates: wide x 0-1200, ground at the bottom (y 1000); tall adds sky up to y -650.
     data-tall="<transform>" moves an element on tall screens; class only-wide / only-tall shows it in one layout only. -->
  <defs>
    <filter id="soft" x="-5%" y="-10%" width="110%" height="130%">
      <feDropShadow dx="0" dy="-2" stdDeviation="5" flood-color="#0a1a2c" flood-opacity=".3"/>
    </filter>
    <filter id="aurBlur" x="-10%" y="-20%" width="120%" height="140%"><feGaussianBlur stdDeviation="7"/></filter>
    <filter id="blur3"><feGaussianBlur stdDeviation="3"/></filter>
    <linearGradient id="aurA" x1="0" x2="0" y1="1" y2="0">
      <stop offset="0" stop-color="#bff7de" stop-opacity="0"/>
      <stop offset=".05" stop-color="#a6f0cf" stop-opacity=".55"/>
      <stop offset=".16" stop-color="#6fd3b0" stop-opacity=".3"/>
      <stop offset=".4" stop-color="#4aa6a0" stop-opacity=".1"/>
      <stop offset=".7" stop-color="#7a7fc0" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="aurB" x1="0" x2="0" y1="1" y2="0">
      <stop offset="0" stop-color="#c8f5e6" stop-opacity="0"/>
      <stop offset=".06" stop-color="#9be6cf" stop-opacity=".4"/>
      <stop offset=".2" stop-color="#5fb7b0" stop-opacity=".2"/>
      <stop offset=".45" stop-color="#8a86c8" stop-opacity=".07"/>
      <stop offset=".75" stop-color="#8a86c8" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="aurFade" x1="0" x2="0" y1="1" y2="0">
      <stop offset="0" stop-color="#000"/><stop offset=".04" stop-color="#bbb"/><stop offset=".25" stop-color="#444"/><stop offset=".55" stop-color="#000"/>
    </linearGradient>
    <mask id="aurMask" maskContentUnits="objectBoundingBox"><rect width="1" height="1" fill="url(#aurFade)"/></mask>
    <pattern id="rays" width="97" height="10" patternUnits="userSpaceOnUse">
      <rect x="0" width="6" height="10" fill="#d6fff0" opacity=".2"/><rect x="17" width="3" height="10" fill="#d6fff0" opacity=".14"/>
      <rect x="31" width="10" height="10" fill="#d6fff0" opacity=".1"/><rect x="52" width="4" height="10" fill="#d6fff0" opacity=".18"/>
      <rect x="66" width="7" height="10" fill="#d6fff0" opacity=".08"/><rect x="85" width="3" height="10" fill="#d6fff0" opacity=".16"/>
    </pattern>
    <radialGradient id="moonGlow"><stop offset="0" stop-color="#f3f1e2" stop-opacity=".45"/><stop offset=".35" stop-color="#d9e4ee" stop-opacity=".16"/><stop offset="1" stop-color="#d9e4ee" stop-opacity="0"/></radialGradient>
    <radialGradient id="warm"><stop offset="0" stop-color="#ffc874" stop-opacity=".55"/><stop offset="1" stop-color="#ff9a3c" stop-opacity="0"/></radialGradient>
    <linearGradient id="pane" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#ffe2a0"/><stop offset="1" stop-color="#f3ad55"/></linearGradient>
    <linearGradient id="glass" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#4f7192"/><stop offset=".45" stop-color="#2f4e6c"/><stop offset=".5" stop-color="#4a6c8c"/><stop offset=".55" stop-color="#2f4e6c"/><stop offset="1" stop-color="#28435f"/></linearGradient>
    <linearGradient id="haze" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#9fb8cf" stop-opacity="0"/><stop offset="1" stop-color="#9fb8cf" stop-opacity=".55"/></linearGradient>
    <linearGradient id="water" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#3d5f7d"/><stop offset=".5" stop-color="#2b4a66"/><stop offset="1" stop-color="#213c56"/></linearGradient>
    <linearGradient id="reflFade" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <mask id="reflMask" maskUnits="userSpaceOnUse" x="-3000" y="620" width="7200" height="240"><rect x="-3000" y="625" width="7200" height="230" fill="url(#reflFade)"/></mask>
    <linearGradient id="snowFront" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#eef3f8"/><stop offset="1" stop-color="#cfdbe8"/></linearGradient>
    <linearGradient id="snowMid" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#d9e3ee"/><stop offset="1" stop-color="#b3c4d6"/></linearGradient>
    ${far.slice(0, far.indexOf("</clipPath>") + 11)}
    ${near.slice(0, near.indexOf("</clipPath>") + 11)}
  </defs>

  <g id="sky-stars"></g>
  <circle cx="1080" cy="130" r="420" fill="url(#moonGlow)" data-tall="translate(-200,-700)"/>
  ${auroraWide}
  ${auroraTall}

  <!-- mountains rising from the fjord -->
  ${far.slice(far.indexOf("</clipPath>") + 11)}
  ${near.slice(near.indexOf("</clipPath>") + 11)}

  <!-- far shore with a thin line of trees -->
  <path d="M-3000,622 L4200,622 V640 H-3000 Z ${farShore.body}" fill="#2e4a63"/>

  <!-- fjord: water, mirrored mountains, moon path -->
  <rect x="-3000" y="630" width="7200" height="260" fill="url(#water)"/>
  <g mask="url(#reflMask)" opacity=".55"><use href="#mNear" transform="matrix(1 0 0 -1 0 1262)"/></g>
  <g class="moonpath" data-tall="translate(-200,0)" fill="#e9eedf" filter="url(#blur3)">
    <rect x="1040" y="648" width="80" height="3" rx="1.5" opacity=".55"/><rect x="1056" y="664" width="52" height="3" rx="1.5" opacity=".5"/>
    <rect x="1030" y="682" width="96" height="3" rx="1.5" opacity=".45"/><rect x="1062" y="700" width="40" height="3" rx="1.5" opacity=".45"/>
    <rect x="1036" y="720" width="70" height="3" rx="1.5" opacity=".4"/><rect x="1050" y="744" width="60" height="3" rx="1.5" opacity=".35"/>
    <rect x="1020" y="770" width="100" height="3" rx="1.5" opacity=".3"/><rect x="1058" y="798" width="44" height="3" rx="1.5" opacity=".25"/>
  </g>
  <g stroke="#a9c0d4" stroke-width="1.5" stroke-linecap="round" opacity=".35">
    <path d="M60 700 H150 M190 726 H260 M30 750 H90 M-120 712 H-20 M-260 740 H-180 M320 846 H420 M760 850 H860 M560 862 H640 M-60 800 H40"/>
  </g>
  <path d="M-3000 632 H4200" stroke="#7d9bb6" stroke-width="2" opacity=".45"/>

  <!-- snowy land behind the cabins, with trees -->
  <path filter="url(#soft)" d="M-3000,760 L-200,750 Q-60 730 60 700 Q120 676 150 676 L200 680 Q260 700 300 716 L420 690 Q520 664 640 660 Q820 654 1000 660 Q1200 654 1500 650 L4200 640 V776 H-3000 Z" fill="url(#snowMid)"/>
  <path d="M-3000 776 H4200" stroke="#eef3f8" stroke-width="2" opacity=".6"/>
  <path filter="url(#soft)" d="${backTrees.body}" fill="#2b4556"/>
  <path d="${backTrees.snow}" fill="#d3dfea" opacity=".75"/>

  <!-- jetty and rorbuer on stilts over the water -->
  <g fill="#2a2c30">
    <rect x="296" y="768" width="96" height="9" rx="2"/>
    <rect x="302" y="776" width="6" height="52"/><rect x="340" y="776" width="6" height="52"/><rect x="378" y="776" width="6" height="52"/>
  </g>
  ${rorbu({ x: 380, y: 650, w: 140, h: 130, peak: 585, color: "#9b4034", dark: "#6e2a22", stilt: 48 })}
  ${rorbu({ x: 560, y: 565, w: 220, h: 215, peak: 440, color: "#c09048", dark: "#8a6630", stilt: 48 })}
  ${rorbu({ x: 820, y: 620, w: 140, h: 160, peak: 530, color: "#a3463a", dark: "#73302a", stilt: 48 })}
  <rect x="722" y="476" width="24" height="56" fill="#3a3533"/><path d="M717 478 Q734 466 751 478 V482 H717 Z" fill="#eef3f7"/>
  <!-- stilt and window reflections -->
  <g opacity=".3" filter="url(#blur3)">
    <path d="M386 836 h6 v30 h-6 Z M566 836 h6 v34 h-6 Z M770 836 h6 v34 h-6 Z M826 836 h6 v30 h-6 Z M952 836 h6 v30 h-6 Z" fill="#1d2a36"/>
    <path d="M420 840 h36 v4 h-36 Z M610 846 h40 v4 h-40 Z M700 852 h44 v4 h-44 Z M860 842 h40 v4 h-40 Z" fill="#ffcf85"/>
  </g>
  <path filter="url(#soft)" d="${midTrees.body}" fill="#22394a"/>
  <path d="${midTrees.snow}" fill="#dbe5ef" opacity=".85"/>

  <!-- foreground snow bank -->
  <path filter="url(#soft)" d="M-3000,880 L60,872 Q180 846 300 856 Q440 868 560 860 Q660 852 760 858 Q900 866 1000 858 Q1100 850 1200 858 L4200 850 V5000 H-3000 Z" fill="url(#snowFront)"/>
  <path d="M600 990 Q700 930 900 900 M620 996 Q720 936 910 906" stroke="#bccbdb" stroke-width="3" fill="none" opacity=".7"/>
  <path d="M-3000,895 L60,890 Q200 868 330 874" stroke="#ffffff" stroke-width="2" fill="none" opacity=".5"/>

  <!-- big snowy firs at the sides (kept clear of the boat) -->
  <path filter="url(#soft)" d="${bigTrees.body}" fill="#1b3140"/>
  <path d="${bigTrees.snow}" fill="#e3ebf3" opacity=".9"/>
  <path d="M-3000,990 Q0 962 300 985 Q600 1008 900 982 Q1100 968 4200 990 V5000 H-3000 Z" fill="#f1f5f9" filter="url(#soft)"/>
`;
fs.writeFileSync(OUT, svg);
console.log("ok", Math.round(svg.length / 1024) + " KB");
