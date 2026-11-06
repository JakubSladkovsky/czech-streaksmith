/** Lightweight canvas confetti + haptic feedback, no dependencies. */
export function celebrate() {
  if (typeof window === "undefined") return;
  try {
    navigator.vibrate?.([30, 40, 60]);
  } catch {}
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const css = getComputedStyle(document.documentElement);
  const colors = ["--flame", "--flame-glow", "--freeze", "--foreground"].map((v) => css.getPropertyValue(v).trim());
  const c = document.createElement("canvas");
  c.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:60";
  c.width = innerWidth * devicePixelRatio;
  c.height = innerHeight * devicePixelRatio;
  document.body.appendChild(c);
  const ctx = c.getContext("2d")!;
  ctx.scale(devicePixelRatio, devicePixelRatio);
  const ps = Array.from({ length: 120 }, () => ({
    x: innerWidth / 2,
    y: innerHeight * 0.7,
    vx: (Math.random() - 0.5) * 14,
    vy: -Math.random() * 16 - 6,
    r: Math.random() * Math.PI,
    s: Math.random() * 6 + 4,
    c: colors[Math.floor(Math.random() * colors.length)]!,
  }));
  const start = performance.now();
  const tick = (t: number) => {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    for (const p of ps) {
      p.vy += 0.45;
      p.x += p.vx;
      p.y += p.vy;
      p.r += 0.15;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.r);
      ctx.fillStyle = p.c;
      ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
      ctx.restore();
    }
    if (t - start < 2200) requestAnimationFrame(tick);
    else c.remove();
  };
  requestAnimationFrame(tick);
}
