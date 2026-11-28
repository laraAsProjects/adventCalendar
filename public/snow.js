// Gentle falling snow on a full-screen canvas (switched off for "reduce motion").
(() => {
  const c = document.getElementById("snow");
  if (!c || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const ctx = c.getContext("2d");
  let w, h, flakes = [];
  const snowColor = getComputedStyle(document.documentElement).getPropertyValue("--snow").trim() || "#fff";
  function resize() {
    const dpr = 1; // soft flakes need no high-res canvas: up to 4x fewer pixels on sharp screens
    w = innerWidth; h = innerHeight;
    c.width = w * dpr; c.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round(Math.min(120, (w * h) / 11000));
    flakes = Array.from({ length: n }, () => newFlake(true));
  }
  function newFlake(anywhere) {
    const r = 1 + Math.random() * 2.8;
    return { x: Math.random() * w, y: anywhere ? Math.random() * h : -10, r, v: 0.3 + r * 0.25, drift: Math.random() * Math.PI * 2, level: Math.floor(Math.random() * 3) };
  }
  // 30 frames per second look the same for slow snow and halve the work.
  let last = 0;
  function tick(now) {
    requestAnimationFrame(tick);
    if (now - last < 31) return;
    const step = last ? Math.min((now - last) / 16.7, 3) : 1; // same speed at any frame rate
    last = now;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = snowColor;
    // Three brightness levels, each drawn as one shape: far fewer drawing calls.
    for (let level = 0; level < 3; level++) {
      ctx.globalAlpha = 0.55 + level * 0.2;
      ctx.beginPath();
      for (const f of flakes) {
        if (f.level !== level) continue;
        f.y += f.v * step; f.drift += 0.01 * step; f.x += Math.sin(f.drift) * 0.4 * step;
        if (f.y > h + 10) Object.assign(f, newFlake(false), { level });
        ctx.moveTo(f.x + f.r, f.y);
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      }
      ctx.fill();
    }
  }
  addEventListener("resize", resize);
  resize(); requestAnimationFrame(tick);
})();
