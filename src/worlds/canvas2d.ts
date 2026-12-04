import { clamp, PROFILES, SKY, smooth, TAU, unit } from "./scene";
import type { Scene, Shot, Vec } from "./scene";

interface Portrait {
  body: HTMLCanvasElement;
  clouds: HTMLCanvasElement;
  radius: number;
}

const cloudMargin = 1.115;
const dot = (x: number, y: number, z: number, [a, b, c]: Vec) =>
  x * a + y * b + z * c;

function portrait(scene: Scene, angle: number, frozen: boolean): Portrait {
  const { map, id } = scene;
  const radius = Math.max(
    115,
    Math.min(360, Math.ceil(scene.sphere[2] * 1.12)),
  );
  const size = Math.ceil(radius * 2 * cloudMargin);
  const p = PROFILES[id];
  const body = document.createElement("canvas");
  const clouds = document.createElement("canvas");
  body.width = body.height = clouds.width = clouds.height = size;
  const ctx = body.getContext("2d")!;
  const cloudCtx = clouds.getContext("2d")!;
  const image = ctx.createImageData(size, size);
  const cloudImage = cloudCtx.createImageData(size, size);
  const cos = Math.cos(p.tilt);
  const sin = Math.sin(p.tilt);
  const shine = unit(p.light[0], p.light[1], 1 + p.light[2]);
  const fillShine = unit(p.fill[0], p.fill[1], 1 + p.fill[2]);
  const sample = (u: number, v: number) =>
    (Math.min(map.height - 1, Math.floor(v * map.height)) * map.width +
      (Math.floor(u * map.width) & (map.width - 1))) *
    4;
  for (let j = 0; j < size; j++) {
    const y = (size / 2 - j - 0.5) / radius;
    for (let i = 0; i < size; i++) {
      const x = (i - size / 2 + 0.5) / radius;
      const r = Math.hypot(x, y);
      const edgeX = x / Math.max(0.001, r);
      const edgeY = y / Math.max(0.001, r);
      const rl = smooth(-0.25, 0.83, dot(edgeX, edgeY, 0, p.light));
      const secondary =
        smooth(-0.12, 0.94, dot(edgeX, edgeY, 0, p.fill)) *
        Math.hypot(...p.fill);
      const t = (j * size + i) * 4;
      if (r >= 1) {
        const halo =
          Math.exp(-(r - 1) * 55) *
          p.atmosphere *
          (0.67 * rl + 0.43 * secondary + 0.036);
        if (halo * 255 < 1) continue;
        for (let c = 0; c < 3; c++) image.data[t + c] = p.air[c] * 255;
        image.data[t + 3] = halo * 255;
        continue;
      }
      const z = Math.sqrt(1 - r * r);
      const nx = x * cos + y * sin;
      const ny = y * cos - x * sin;
      const u = 0.5 + Math.atan2(nx, z) / TAU + angle;
      const v = 0.5 - Math.asin(ny) / Math.PI;
      const index = sample(u, v);
      const cloudIndex = sample(u + 0.012, v) / 2;
      const material = map.pixels[index + 3] / 255;
      const relief =
        (map.weather[sample(u + 0.004, v) / 2 + 1] -
          map.weather[sample(u - 0.004, v) / 2 + 1]) /
        255;
      const incidence = dot(x, y, z, p.light) + relief * 0.18;
      const daylight = smooth(-0.13, 0.14, incidence);
      const fill = Math.max(0, dot(x, y, z, p.fill));
      const diffuse =
        daylight * (0.178 + 0.8 * Math.max(0, incidence)) + fill * 0.27;
      const limb = 0.65 + 0.35 * Math.sqrt(z);
      const fresnel =
        (1 - z) ** 4 * p.atmosphere * (0.57 * rl + 0.33 * secondary);
      const glint =
        Math.max(0, dot(x, y, z, shine)) ** (id === "hoth" ? 22 : 52) *
        material *
        p.spec *
        daylight;
      const rimGlint =
        id === "tatooine"
          ? (1 - z) ** 5 *
            0.23 *
            (Math.max(0, dot(x, y, 0, p.light)) ** 13 +
              Math.max(0, dot(x, y, 0, fillShine)) ** 14)
          : 0;
      const emission =
        material *
        (id === "mustafar"
          ? 0.68 + 0.57 * (1 - daylight)
          : 1.03 * (1 - smooth(-0.15, 0.42, incidence)));
      const vapor = (map.weather[cloudIndex] / 255) * p.clouds;
      if (vapor > 0.006) {
        for (let c = 0; c < 3; c++)
          cloudImage.data[t + c] =
            255 *
            (p.cloudTint[c] * (0.16 + 0.8 * Math.max(0, incidence)) +
              fresnel * p.air[c]);
        cloudImage.data[t + 3] = 255 * clamp(vapor * (0.68 + 0.32 * z));
      }
      for (let c = 0; c < 3; c++) {
        const daylightColor = id === "tatooine" ? [1, 0.92, 0.79][c] : 1;
        const surface =
          (map.pixels[index + c] / 255) *
          (diffuse * daylightColor + p.ambient * p.shade[c]) *
          limb;
        image.data[t + c] =
          255 *
          clamp(
            surface +
              p.air[c] * (fresnel + rimGlint) +
              glint * [0.79, 0.9, 1][c] +
              emission * p.emission[c],
          );
      }
      image.data[t + 3] = 255 * smooth(0, 1 / radius, 1 - r);
    }
  }
  ctx.putImageData(image, 0, 0);
  cloudCtx.putImageData(cloudImage, 0, 0);
  if (frozen) {
    ctx.drawImage(clouds, 0, 0);
    cloudCtx.clearRect(0, 0, size, size);
  }
  return { body, clouds, radius };
}

export class CanvasRenderer {
  private ctx: CanvasRenderingContext2D;
  private portraits = new WeakMap<Scene, Portrait>();
  constructor(private canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext("2d", { alpha: false })!;
  }
  resize(width: number, height: number, ratio: number) {
    this.canvas.width = Math.max(1, Math.round(width * Math.min(ratio, 1.5)));
    this.canvas.height = Math.max(1, Math.round(height * Math.min(ratio, 1.5)));
    this.ctx.setTransform(
      this.canvas.width / width,
      0,
      0,
      this.canvas.height / height,
      0,
      0,
    );
  }
  invalidate() {
    this.portraits = new WeakMap();
  }
  draw(
    width: number,
    height: number,
    shots: readonly Shot[],
    time: number,
    frozen: boolean,
  ) {
    const ctx = this.ctx;
    ctx.fillStyle = SKY;
    ctx.fillRect(0, 0, width, height);
    for (const { scene, opacity, offset, angle } of shots) {
      ctx.globalAlpha = opacity;
      ctx.drawImage(scene.sky, offset, 0, width, height);
      let image = this.portraits.get(scene);
      if (!image) {
        image = portrait(scene, angle, frozen);
        this.portraits.set(scene, image);
      }
      const [x, y, r] = scene.sphere;
      const size = (image.body.width * r) / image.radius;
      const left = offset + x - size / 2;
      ctx.drawImage(image.body, left, y - size / 2, size, size);
      if (!frozen) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(offset + x, y, r - 0.7, 0, TAU);
        ctx.clip();
        ctx.drawImage(
          image.clouds,
          left + Math.sin(time / 16000) * r * 0.014,
          y - size / 2,
          size,
          size,
        );
        ctx.restore();
      }
    }
    ctx.globalAlpha = 1;
  }
}
