export function startSky(motion: MediaQueryList) {
  const canvas = document.querySelector<HTMLCanvasElement>("#universe")!;
  const context = canvas.getContext("2d", { alpha: false });
  if (!context) return { jump() {} };

  const paint = context;
  const duration = 715;
  let seed = 5391;
  let width = 0;
  let height = 0;
  let scheduled = 0;
  let jumpStart = -Infinity;
  let vignette: CanvasGradient;

  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  const stars = Array.from({ length: 205 }, () => ({
    x: random(),
    y: random(),
    radius: 0.3 + random() * 0.62,
    alpha: 0.09 + random() * 0.18,
    depth: 0.35 + random() * 0.65,
  }));

  function draw(now: number) {
    scheduled = 0;
    const phase = (now - jumpStart) / duration;
    const jumping = !motion.matches && phase < 1;
    const stretch = jumping ? Math.sin(Math.max(0, phase) * Math.PI) : 0;
    const offset = motion.matches ? 0 : window.scrollY * 0.014;
    paint.fillStyle = "#05070c";
    paint.fillRect(0, 0, width, height);
    paint.fillStyle = "#d1d1d1";
    paint.strokeStyle = "#d1d1d1";

    const count = Math.min(stars.length, Math.ceil((width * height) / 7200));
    for (let index = 0; index < count; index += 1) {
      const star = stars[index];
      const x = star.x * width;
      const y =
        (((star.y * height - offset * star.depth) % height) + height) % height;
      paint.globalAlpha = star.alpha;
      paint.beginPath();

      if (stretch > 0) {
        paint.moveTo(x, y);
        paint.lineTo(
          x + (x - width / 2) * stretch * 0.54,
          y + (y - height / 2) * stretch * 0.54,
        );
        paint.lineWidth = star.radius;
        paint.stroke();
      } else {
        paint.arc(x, y, star.radius, 0, Math.PI * 2);
        paint.fill();
      }
    }

    paint.globalAlpha = 1;
    paint.fillStyle = vignette;
    paint.fillRect(0, 0, width, height);
    canvas.dataset.rendered = "true";
    if (jumping) schedule();
  }

  function schedule() {
    if (!scheduled) scheduled = requestAnimationFrame(draw);
  }

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    paint.setTransform(ratio, 0, 0, ratio, 0, 0);
    vignette = paint.createRadialGradient(
      width / 2,
      height / 2,
      0,
      width / 2,
      height / 2,
      Math.hypot(width, height) * 0.5,
    );
    vignette.addColorStop(0, "#00000000");
    vignette.addColorStop(1, "#000000b3");
    schedule();
  }

  resize();
  window.addEventListener("resize", resize, { passive: true });
  window.addEventListener(
    "scroll",
    () => {
      if (!motion.matches) schedule();
    },
    { passive: true },
  );
  motion.addEventListener("change", schedule);
  return {
    jump() {
      if (motion.matches || Number.isFinite(jumpStart)) return;
      jumpStart = performance.now();
      canvas.dataset.jumps = "1";
      schedule();
    },
  };
}
