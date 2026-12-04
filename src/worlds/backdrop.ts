import { clamp, mix, random, SKY, smooth, TAU } from "./scene";
import type { RGB } from "./scene";
import type { Profile } from "./scene";

function reliefDisk(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  giant: boolean,
  seed: number,
) {
  const size = Math.ceil(2 * radius + 2);
  const buffer = document.createElement("canvas");
  buffer.width = buffer.height = size;
  const layer = buffer.getContext("2d")!;
  const image = layer.createImageData(size, size);
  const rand = random(seed);
  const craters = Array.from({ length: 10 }, () => [
    rand() * 1.65 - 0.8,
    rand() * 1.65 - 0.8,
    0.025 + rand() * 0.18,
  ]);
  const bands: RGB[] = [
    [0.105, 0.12, 0.148],
    [0.25, 0.29, 0.327],
    [0.37, 0.35, 0.32],
    [0.24, 0.247, 0.25],
    [0.365, 0.302, 0.25],
    [0.19, 0.196, 0.215],
  ];
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      const x = (i - size / 2 + 0.5) / radius;
      const y = (size / 2 - j - 0.5) / radius;
      const length = x * x + y * y;
      if (length >= 1) continue;
      const z = Math.sqrt(1 - length);
      const light = 0.12 + 0.88 * Math.max(0, -0.6 * x + 0.56 * y + 0.42 * z);
      const longitude = Math.atan2(x, z);
      const stripe = Math.asin(clamp((y + 0.24 * x + 1) / 2) * 2 - 1);
      const axial =
        stripe +
        0.103 * (z - 0.5) +
        0.019 * Math.sin(3 * longitude + 1.9 * stripe) +
        0.008 * Math.cos(15 * longitude + 14 * stripe);
      const warp = axial * 13 + 19;
      const b0 = bands[Math.floor(warp + 60) % bands.length];
      const b1 = bands[(Math.floor(warp + 60) + 1) % bands.length];
      const filaments =
        0.031 * Math.sin(axial * 223 + 0.55 * Math.cos(longitude * 22)) +
        0.021 * Math.cos(axial * 97 - 0.6 * Math.sin(longitude * 18));
      const texture =
        0.44 +
        0.1 * Math.sin(6 * x + 1.1 * y + seed) * Math.sin(10 * y + 3 * z) +
        0.098 * Math.cos(17 * z - 11 * x + 14 * y) +
        0.032 * Math.sin(75 * x + 62 * y + 32 * z);
      let crater = 0;
      if (!giant) {
        for (const [a, b, r] of craters) {
          const s = ((x - a) ** 2 + (y - b) ** 2) / (r * r);
          if (s < 1.3) crater += s < 0.75 ? -0.15 : 0.1 * (1.3 - s);
        }
      }
      const p = (j * size + i) * 4;
      for (let c = 0; c < 3; c++) {
        const color = giant
          ? mix(b0[c], b1[c], smooth(0.13, 0.96, warp - Math.floor(warp))) +
            filaments
          : (texture + crater) * [0.95, 0.86, 0.73][c];
        image.data[p + c] =
          255 * clamp(color * light + (giant ? 0.018 * (1 - z) : 0));
      }
      image.data[p + 3] =
        255 * smooth(0, Math.min(0.09, 2 / radius), 1 - length);
    }
  }
  layer.putImageData(image, 0, 0);
  ctx.drawImage(buffer, cx - size / 2, cy - size / 2);
}

export function paintBackdrop(
  id: string,
  profile: Profile,
  width: number,
  height: number,
) {
  const sky = document.createElement("canvas");
  const scale = Math.min(1, 960 / Math.max(width, height));
  const w = (sky.width = Math.max(1, Math.round(width * scale)));
  const h = (sky.height = Math.max(1, Math.round(height * scale)));
  const s = Math.min(w, h);
  const ctx = sky.getContext("2d")!;
  const rng = random(profile.seed * 43);
  ctx.fillStyle = SKY;
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 145; i++) {
    const x = rng() * w;
    const y = rng() * h;
    const p = rng();
    const opacity =
      (0.18 + 0.61 * p ** 3) *
      smooth(0, 0.13, Math.min(x / w, y / h, 1 - x / w, 1 - y / h));
    ctx.fillStyle = `rgba(${p < 0.2 ? "218,210,195" : "185,203,225"},${opacity})`;
    ctx.beginPath();
    ctx.arc(
      x,
      y,
      (p > 0.97 ? 1.22 : 0.36 + 0.59 * rng()) * Math.max(0.74, s / 550),
      0,
      TAU,
    );
    ctx.fill();
  }
  if (id === "tatooine") {
    for (const [x, y, r, center, edge] of [
      [0.148, 0.169, 0.035, "#fff9db", "#f7b67b"],
      [0.246, 0.239, 0.02, "#ffeccc", "#ed9e72"],
    ] as const) {
      const sun = ctx.createRadialGradient(
        w * x - s * r * 0.2,
        h * y - s * r * 0.2,
        0,
        w * x,
        h * y,
        s * r,
      );
      sun.addColorStop(0, center);
      sun.addColorStop(0.64, center);
      sun.addColorStop(1, edge);
      ctx.fillStyle = sun;
      ctx.beginPath();
      ctx.arc(w * x, h * y, s * r, 0, TAU);
      ctx.fill();
    }
    for (const [i, [x, y, r]] of [
      [0.85, 0.22, 0.032],
      [0.91, 0.73, 0.021],
      [0.129, 0.774, 0.016],
    ].entries())
      reliefDisk(ctx, w * x, h * y, s * r, false, 27 + i * 19);
  }
  if (id === "hoth") {
    for (const [i, [x, y, r]] of [
      [0.78, 0.168, 0.026],
      [0.12, 0.33, 0.017],
      [0.9, 0.75, 0.014],
    ].entries())
      reliefDisk(ctx, w * x, h * y, s * r, false, 87 + i * 13);
    for (let i = 0; i < 98; i++) {
      const x = w * (0.12 + 0.83 * rng());
      const y = h * (0.68 + 0.27 * rng() - (0.68 * x) / w);
      const r = s * (0.0013 + 0.013 * rng() ** 3);
      const shade = Math.round(32 + 73 * rng());
      ctx.beginPath();
      for (let j = 0; j < 7; j++) {
        const a = (TAU * j) / 7;
        const d = r * (0.58 + rng() * 0.55);
        ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.73);
      }
      ctx.closePath();
      const rock = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
      rock.addColorStop(0, `rgb(${shade},${shade + 9},${shade + 22})`);
      rock.addColorStop(0.64, "#151a22");
      ctx.fillStyle = rock;
      ctx.fill();
    }
  }
  if (id === "endor") reliefDisk(ctx, w * 0.127, h * 0.225, s * 0.63, true, 91);
  if (id === "coruscant") {
    for (const [i, [x, y, r]] of [
      [0.143, 0.21, 0.023],
      [0.88, 0.158, 0.029],
      [0.926, 0.7, 0.018],
      [0.17, 0.878, 0.014],
    ].entries())
      reliefDisk(ctx, w * x, h * y, s * r, false, 121 + i * 21);
  }
  // Fade the edge of the scene into the section around the canvas.
  const sides = ctx.createLinearGradient(0, 0, w, 0);
  const vertical = ctx.createLinearGradient(0, 0, 0, h);
  for (const [gradient, end] of [
    [sides, 0.062],
    [vertical, 0.075],
  ] as const) {
    gradient.addColorStop(0, SKY);
    gradient.addColorStop(end, "rgba(5,7,12,0)");
    gradient.addColorStop(1 - end, "rgba(5,7,12,0)");
    gradient.addColorStop(1, SKY);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);
  }
  return sky;
}
