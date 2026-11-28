// Generates public/themes/nordic/scene.svg (paper-cut Nordic night).
const fs = require("fs");
const OUT = require("path").join(__dirname, "..", "public", "themes", "nordic", "scene.svg");
let seed = 11;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const f = (n) => Math.round(n * 10) / 10;

// ---------- fir tree (paper-cut, notched tiers) ----------
function fir(x, base, h, w, tiers) {
  tiers = tiers || Math.max(4, Math.round(h / 32));
  const top = base - h * 0.95;
  const R = [], L = [];
  for (let i = 1; i <= tiers; i++) {
    const y = top + ((base - h * 0.08 - top) * i) / tiers;
    const wi = (w / 2) * (0.25 + 0.75 * (i / tiers));
    const tip = y + (h / tiers) * 0.12;
    R.push(`${f(x + wi)},${f(tip)}`);
    if (i < tiers) R.push(`${f(x + wi * 0.42)},${f(y - (h / tiers) * 0.05)}`);
    L.unshift(`${f(x - wi)},${f(tip)}`);
    if (i < tiers) L.unshift(`${f(x - wi * 0.42)},${f(y - (h / tiers) * 0.05)}`);
  }
  const tw = Math.max(3, w * 0.07);
  return `M${f(x)},${f(top - h * 0.05)} L${R.join(" L")} L${f(x + tw)},${f(base - h * 0.08 + 2)} L${f(x + tw)},${f(base + 2)} L${f(x - tw)},${f(base + 2)} L${f(x - tw)},${f(base - h * 0.08 + 2)} L${L.join(" L")} Z`;
}
// snow on the tiers of a fir (thin lighter slivers on top of each tier)
function firSnow(x, base, h, w, tiers) {
  tiers = tiers || Math.max(4, Math.round(h / 32));
  const top = base - h * 0.95;
  let d = "";
  for (let i = 1; i <= tiers; i++) {
    const y = top + ((base - h * 0.08 - top) * i) / tiers;
    const wi = (w / 2) * (0.25 + 0.75 * (i / tiers));
    const tip = y + (h / tiers) * 0.12;
    const ny = y - (h / tiers) * 0.05;
    if (i % 2 === 0 || i === tiers) continue;
    d += `M${f(x + wi * 0.42)},${f(ny)} L${f(x + wi)},${f(tip)} L${f(x + wi * 0.6)},${f(tip - 4)} Z `;
  }
  return d;
}
function forest(x0, x1, base, hMin, hMax, gap, jitterY = 0, widthK = 0.42) {
  let d = "";
  for (let x = x0; x < x1; x += gap * (0.6 + rnd() * 0.8)) {
    const h = hMin + rnd() * (hMax - hMin);
    d += fir(x, base + rnd() * jitterY, h, h * widthK) + " ";
  }
  return d;
}

// ---------- mountains ----------
function ridge(pts, base) {
  return `M-3000,${base} L${pts.map(([x, y]) => `${x},${y}`).join(" L")} L4200,${base} V5000 H-3000 Z`;
}
function caps(pts, t, jag) {
  let d = "";
  for (let i = 1; i < pts.length - 1; i++) {
    const [px, py] = pts[i], [ax, ay] = pts[i - 1], [bx, by] = pts[i + 1];
    if (py > ay || py > by) continue; // only peaks
    const A = [px + (ax - px) * t, py + (ay - py) * t];
    const B = [px + (bx - px) * t, py + (by - py) * t];
    let s = `M${f(px)},${f(py)} L${f(B[0])},${f(B[1])}`;
    const n = 5;
    for (let k = 1; k < n; k++) {
      const x = B[0] + ((A[0] - B[0]) * k) / n, y = B[1] + ((A[1] - B[1]) * k) / n;
      s += ` L${f(x)},${f(y + (k % 2 ? jag : -jag * 0.3))}`;
    }
    d += s + ` L${f(A[0])},${f(A[1])} Z `;
  }
  return d;
}
const farPts = [[-1500, 560], [-1250, 380], [-1000, 520], [-760, 330], [-520, 480], [-300, 360], [-80, 500], [130, 350], [300, 450], [470, 300], [640, 440], [800, 340], [960, 470], [1120, 320], [1320, 460], [1520, 350], [1760, 500], [2000, 360], [2250, 520], [2500, 400], [2750, 560]];
const nearPts = [[-1500, 600], [-1180, 470], [-900, 590], [-640, 450], [-380, 580], [-150, 470], [60, 560], [250, 440], [420, 570], [560, 520], [700, 590], [880, 480], [1050, 570], [1230, 430], [1420, 580], [1650, 470], [1900, 590], [2150, 480], [2400, 600], [2750, 520]];

// ---------- aurora curtains ----------
function curtain(x0, x1, yBottom, amp, height, phase) {
  const n = 40, bot = [], top = [];
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n;
    const t = (x - x0) / 260; const y = yBottom + Math.sin(t * 1.1 + phase) * amp + Math.sin(t * 0.43 + phase * 2) * amp * 0.7;
    bot.push([x, y]);
    top.push([x + Math.sin(t * 1.3 + phase) * 20, y - height * (0.9 + 0.1 * Math.sin(t * 0.8 + phase * 3))]);
  }
  const p = (a) => a.map(([x, y]) => `${f(x)},${f(y)}`);
  return `M${p(bot).join(" L")} L${p(top.reverse()).join(" L")} Z`;
}
function aurora(cls, yShift, hK) {
  return `<g class="aurora ${cls}">
    <g transform="rotate(-7 600 330)"><g class="a1"><path d="${curtain(-1600, 2800, 330, 50, 300, 0.4)}" fill="url(#aurA)"/><path d="${curtain(-1600, 2800, 330, 50, 300, 0.4)}" fill="url(#rays)" mask="url(#aurMask)"/></g></g>
    <g transform="rotate(5 600 250)"><g class="a2"><path d="${curtain(-1600, 2800, 250, 60, 260, 2.1)}" fill="url(#aurB)"/><path d="${curtain(-1600, 2800, 250, 60, 260, 2.1)}" fill="url(#rays)" mask="url(#aurMask)"/></g></g>
    <g transform="rotate(-3 600 400)"><g class="a3"><path d="${curtain(-1600, 2800, 400, 40, 220, 4.3)}" fill="url(#aurA)"/><path d="${curtain(-1600, 2800, 400, 40, 220, 4.3)}" fill="url(#rays)" mask="url(#aurMask)"/></g></g>
  </g>`;
}
function auroraTall() {
  return `<g class="aurora only-tall">
    <g transform="rotate(-16 600 -260)"><g class="a1"><path d="${curtain(-1600, 2800, -260, 70, 520, 0.9)}" fill="url(#aurA)"/><path d="${curtain(-1600, 2800, -260, 70, 520, 0.9)}" fill="url(#rays)" mask="url(#aurMask)"/></g></g>
    <g transform="rotate(12 600 -480)"><g class="a2"><path d="${curtain(-1600, 2800, -480, 60, 420, 2.7)}" fill="url(#aurB)"/><path d="${curtain(-1600, 2800, -480, 60, 420, 2.7)}" fill="url(#rays)" mask="url(#aurMask)"/></g></g>
    <g transform="rotate(-6 600 160)"><g class="a3"><path d="${curtain(-1600, 2800, 160, 55, 380, 5.1)}" fill="url(#aurA)"/><path d="${curtain(-1600, 2800, 160, 55, 380, 5.1)}" fill="url(#rays)" mask="url(#aurMask)"/></g></g>
  </g>`;
}

// ---------- houses ----------
function house({ x, y, w, h, peak, color, roof, plank }) {
  const ex = 18;
  const cx = x + w / 2;
  let s = `<g class="house" filter="url(#paper)">`;
  s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${color}"/>`;
  let lines = "";
  for (let lx = x + 12; lx < x + w - 4; lx += 13) lines += `M${lx},${y + 4} V${y + h} `;
  s += `<path d="${lines}" stroke="${plank}" stroke-width="2" opacity=".55"/>`;
  // gable triangle (wall colour), then roof band with snow
  s += `<polygon points="${x},${y} ${cx},${peak + 14} ${x + w},${y}" fill="${color}"/>`;
  s += `<path d="M${x - ex},${y + 10} L${cx},${peak} L${x + w + ex},${y + 10} L${x + w + ex - 10},${y + 16} L${cx},${peak + 22} L${x - ex + 10},${y + 16} Z" fill="${roof}"/>`;
  s += `<path d="M${x - ex - 4},${y + 8} L${cx},${peak - 6} L${x + w + ex + 4},${y + 8} L${x + w + ex - 2},${y + 13} Q${x + w - 10},${y + 4} ${x + w - 30},${y - 8} L${cx},${peak + 8} L${x + 30},${y - 8} Q${x + 10},${y + 4} ${x - ex + 2},${y + 13} Z" fill="#e6eeec"/>`;
  s += `</g>`;
  return s;
}

const svg = `<!-- nordic theme: paper-cut Nordic winter night. Generated layer by layer (back to front).
     Coordinates: wide x 0-1200, ground at the bottom (y 1000); tall adds sky up to y -850.
     data-tall="<transform>" moves an element on tall screens; class only-wide / only-tall shows it in one layout only. -->
  <defs>
    <filter id="paper" x="-5%" y="-10%" width="110%" height="130%">
      <feDropShadow dx="0" dy="-3" stdDeviation="4" flood-color="#020b12" flood-opacity=".55"/>
    </filter>
    <filter id="paperSoft" x="-5%" y="-10%" width="110%" height="130%">
      <feDropShadow dx="0" dy="-2" stdDeviation="6" flood-color="#020b12" flood-opacity=".4"/>
    </filter>
    <linearGradient id="aurA" x1="0" x2="0" y1="1" y2="0">
      <stop offset="0" stop-color="#c8ffe4" stop-opacity="0"/>
      <stop offset=".03" stop-color="#b4fbd8" stop-opacity=".75"/>
      <stop offset=".12" stop-color="#62d9a8" stop-opacity=".42"/>
      <stop offset=".35" stop-color="#2fa48c" stop-opacity=".16"/>
      <stop offset=".7" stop-color="#2a8f8a" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="aurB" x1="0" x2="0" y1="1" y2="0">
      <stop offset="0" stop-color="#c8ffe4" stop-opacity="0"/>
      <stop offset=".04" stop-color="#8eedc8" stop-opacity=".55"/>
      <stop offset=".15" stop-color="#47bba0" stop-opacity=".3"/>
      <stop offset=".4" stop-color="#5a7fb0" stop-opacity=".1"/>
      <stop offset=".75" stop-color="#6a6fb0" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="aurFade" x1="0" x2="0" y1="1" y2="0">
      <stop offset="0" stop-color="#000"/><stop offset=".03" stop-color="#ccc"/><stop offset=".25" stop-color="#444"/><stop offset=".55" stop-color="#000"/>
    </linearGradient>
    <mask id="aurMask" maskContentUnits="objectBoundingBox"><rect width="1" height="1" fill="url(#aurFade)"/></mask>
    <pattern id="rays" width="97" height="10" patternUnits="userSpaceOnUse">
      <rect x="0" width="5" height="10" fill="#c8ffe4" opacity=".22"/><rect x="17" width="2" height="10" fill="#c8ffe4" opacity=".18"/>
      <rect x="31" width="9" height="10" fill="#c8ffe4" opacity=".12"/><rect x="52" width="3" height="10" fill="#c8ffe4" opacity=".22"/>
      <rect x="66" width="6" height="10" fill="#c8ffe4" opacity=".1"/><rect x="85" width="2" height="10" fill="#c8ffe4" opacity=".2"/>
    </pattern>
    <radialGradient id="moonGlow"><stop offset="0" stop-color="#e9f3ea" stop-opacity=".32"/><stop offset="1" stop-color="#e9f3ea" stop-opacity="0"/></radialGradient>
    <radialGradient id="warm"><stop offset="0" stop-color="#ffc874" stop-opacity=".55"/><stop offset="1" stop-color="#ff9a3c" stop-opacity="0"/></radialGradient>
    <linearGradient id="pane" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#ffd58a"/><stop offset="1" stop-color="#f0a24c"/></linearGradient>
    <linearGradient id="water" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#16404c"/><stop offset="1" stop-color="#0c2a35"/></linearGradient>
  </defs>

  <g id="sky-stars"></g>
  <circle cx="1080" cy="130" r="230" fill="url(#moonGlow)" data-tall="translate(-200,-700)"/>
  ${aurora("only-wide", 0, 1)}
  ${auroraTall()}

  <!-- far mountains -->
  <g filter="url(#paperSoft)">
    <path d="${ridge(farPts, 560)}" fill="#24495a"/>
    <path d="${caps(farPts, 0.42, 14)}" fill="#7f9faa"/>
  </g>
  <!-- near mountains -->
  <g filter="url(#paper)">
    <path d="${ridge(nearPts, 600)}" fill="#183a48"/>
    <path d="${caps(nearPts, 0.38, 12)}" fill="#a9c1c5"/>
  </g>
  <!-- far shore forest -->
  <path filter="url(#paper)" d="M-3000,640 L4200,640 V700 H-3000 Z ${forest(-1600, 2800, 642, 22, 46, 16)}" fill="#0f2c36"/>
  <!-- fjord water -->
  <rect x="-3000" y="636" width="7200" height="200" fill="url(#water)"/>
  <g stroke="#5f8f98" stroke-width="2" stroke-linecap="round" opacity=".45" class="ripples">
    <path d="M60 662 H150 M200 690 H300 M40 708 H110 M330 668 H370 M-120 676 H-20 M-260 700 H-180 M140 726 H230"/>
  </g>
  <path d="M-3000 652 H4200" stroke="#2f5d68" stroke-width="2" opacity=".6"/>
  <!-- near shore -->
  <path filter="url(#paper)" d="M-3000,760 L180,758 Q300 752 360 720 Q420 684 520 664 Q640 646 800 650 Q1000 654 1200 640 L4200 630 V5000 H-3000 Z" fill="#8ea8ae"/>
  <!-- forest behind the village -->
  <path filter="url(#paper)" d="${forest(470, 2800, 668, 90, 170, 34, 10)} ${forest(-1600, 140, 760, 120, 200, 40, 6)}" fill="#11323b"/>
  <path d="${(() => { seed = 5; let d = ""; for (let x = 480; x < 2800; x += 34 * (0.6 + rnd() * 0.8)) { const h = 90 + rnd() * 80; d += firSnow(x, 668, h, h * 0.42); } return d; })()}" fill="#5f8188" opacity=".6"/>

  <!-- houses -->
  ${house({ x: 380, y: 650, w: 140, h: 130, peak: 585, color: "#3c565c", roof: "#1b2a30", plank: "#2c4247" })}
  ${house({ x: 560, y: 565, w: 220, h: 215, peak: 440, color: "#5c3533", roof: "#1f2528", plank: "#46282a" })}
  ${house({ x: 820, y: 620, w: 140, h: 160, peak: 530, color: "#5d5241", roof: "#1d2427", plank: "#483f31" })}
  <!-- chimney smoke-free chimneys -->
  <rect x="720" y="470" width="26" height="56" fill="#2a2c2e"/><rect x="715" y="464" width="36" height="10" rx="5" fill="#e6eeec"/>
  <!-- steps and doorstep light -->
  <ellipse cx="670" cy="790" rx="70" ry="14" fill="url(#warm)" class="flicker"/>

  <!-- jetty -->
  <g fill="#2a2420">
    <rect x="300" y="730" width="70" height="8" rx="2"/>
    <rect x="306" y="736" width="6" height="40"/><rect x="356" y="736" width="6" height="40"/>
  </g>

  <!-- middle snow bank (house bases) -->
  <path filter="url(#paper)" d="M-3000,800 L200,798 Q260 790 320 772 Q420 770 520 778 Q600 784 700 776 Q820 768 960 776 Q1100 784 1200 770 L4200 760 V5000 H-3000 Z" fill="#c3d3d4"/>
  <!-- small firs in the middle -->
  <path filter="url(#paper)" d="${fir(990, 790, 150, 66)} ${fir(1040, 800, 110, 50)} ${fir(350, 800, 100, 44)} ${fir(1110, 800, 170, 72)}" fill="#0f2a31"/>

  <!-- foreground snow -->
  <path filter="url(#paper)" d="M-3000,880 L60,872 Q200 850 340 870 Q480 892 640 866 Q800 842 960 866 Q1100 884 1200 860 L4200 850 V5000 H-3000 Z" fill="#dbe5e3"/>
  <!-- tracks in the snow -->
  <path d="M600 990 Q700 930 900 900 M620 996 Q720 936 910 906" stroke="#b6c8c8" stroke-width="3" fill="none" opacity=".7"/>

  <!-- big foreground firs at the sides -->
  <path filter="url(#paper)" d="${fir(40, 960, 560, 230)} ${fir(170, 990, 380, 170)} ${fir(-120, 980, 640, 260)} ${fir(-300, 990, 500, 220)} ${fir(1180, 960, 560, 230)} ${fir(1050, 1000, 330, 150)} ${fir(1330, 990, 640, 260)} ${fir(1500, 990, 520, 220)}" fill="#0a2026"/>
  <path d="${firSnow(40, 960, 560, 230)} ${firSnow(1180, 960, 560, 230)} ${firSnow(-120, 980, 640, 260)} ${firSnow(1330, 990, 640, 260)}" fill="#35565c" opacity=".7"/>
  <path d="M-3000,990 Q0 960 300 985 Q600 1010 900 980 Q1100 965 4200 990 V5000 H-3000 Z" fill="#e8efed" filter="url(#paper)"/>
`;
fs.writeFileSync(OUT, svg);
console.log("ok", svg.length);
