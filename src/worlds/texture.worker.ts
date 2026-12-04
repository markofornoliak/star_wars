import { TAU, clamp, mix, random, smooth } from "./scene";
import type { RGB, Texture, WorldLook } from "./scene";

const SIZE = 2048;

function noise(seed: number) {
  const rand = random(seed);
  const fields = [8, 16, 32, 64, 128, 256, 512].map((width) => {
    const height = width / 2;
    const mask = width - 1;
    const grid = Float32Array.from({ length: width * (height + 1) }, rand);
    // Each pole has a single value across all longitudinal samples.
    grid.fill(grid[0], 0, width);
    grid.fill(grid[width * height], width * height);
    return (u: number, v: number) => {
      const px = u * width;
      const py = clamp(v) * height;
      const x = Math.floor(px);
      const y = Math.min(height - 1, Math.floor(py));
      const fx = px - x;
      const fy = py - y;
      const left = x & mask;
      const right = (x + 1) & mask;
      const row = y * width;
      const tx = fx * fx * (3 - 2 * fx);
      const ty = fy * fy * (3 - 2 * fy);
      return mix(
        mix(grid[row + left], grid[row + right], tx),
        mix(grid[row + width + left], grid[row + width + right], tx),
        ty,
      );
    };
  });
  const n = (band: number, u: number, v: number) => fields[band](u, v);
  const fbm = (u: number, v: number) =>
    0.54 * n(0, u, v) +
    0.27 * n(1, u, v) +
    0.13 * n(2, u, v) +
    0.06 * n(3, u, v);
  return { n, fbm };
}

function terrain(look: WorldLook): Texture {
  const { n, fbm } = noise(look.profile.seed);
  const width = look.authored ? SIZE : SIZE / 2;
  const height = width / 2;
  const pixels = new Uint8Array(width * height * 4);
  const weather = new Uint8Array(width * height * 2);

  function write(
    index: number,
    base: RGB,
    peak: RGB,
    value: number,
    material: number,
    relief: number,
    cloud: number,
  ) {
    for (let channel = 0; channel < 3; channel++)
      pixels[index + channel] = Math.round(
        255 * clamp(mix(base[channel], peak[channel], clamp(value))),
      );
    pixels[index + 3] = Math.round(255 * clamp(material));
    weather[index / 2] = Math.round(255 * clamp(cloud));
    weather[index / 2 + 1] = Math.round(255 * clamp(relief));
  }

  for (let y = 0; y < height; y++) {
    const v = (y + 0.5) / height;
    const pole = Math.abs(v * 2 - 1);
    const latitude = Math.sin(v * Math.PI);
    for (let x = 0; x < width; x++) {
      const u = (x + 0.5) / width;
      const index = (y * width + x) * 4;
      const w = n(1, u, v) - 0.5;
      const xx = u + 0.039 * w * latitude;
      const yy = v + 0.027 * (n(1, u + 0.37, v) - 0.5) * latitude;
      const broad = fbm(xx, yy);
      const detail =
        0.55 * n(4, xx, yy) + 0.28 * n(5, xx, yy) + 0.17 * n(6, xx, yy);
      const grain = n(6, u, v) - 0.5;
      const drift = fbm(
        u + 0.064 * Math.sin(v * TAU * 3) + 0.075 * w,
        v + 0.012 * Math.sin(TAU * u * 4),
      );
      const cloud = smooth(
        0.495,
        0.745,
        drift + 0.095 * n(3, u + 0.42, v) + 0.062 * detail - 0.072 * pole,
      );
      switch (look.model) {
        case "tatooine":
        case "desert": {
          const winding =
            y / height +
            0.112 * n(0, xx, yy) +
            0.063 * n(1, xx, yy) +
            0.017 * n(2, xx, yy) +
            0.006 * n(3, u, v) +
            0.013 * Math.sin(TAU * (2 * u + v));
          const bands =
            0.5 + 0.5 * Math.sin(TAU * (winding * 52 + 0.38 * n(4, u, v)));
          const fine =
            0.5 + 0.5 * Math.sin(TAU * (winding * 116 + 0.27 * n(5, u, v)));
          const erg = smooth(
            0.48,
            0.71,
            broad + 0.12 * detail + 0.22 * n(2, u + 0.32, v),
          );
          const ridges = smooth(0.5, 0.71, n(1, xx + 0.28, yy)) * 0.15;
          const basin = smooth(
            0.54,
            0.71,
            fbm(u + 0.42, v) - 0.12 * (broad - 0.5),
          );
          const salt = basin * (0.71 + 0.29 * detail);
          const value =
            0.14 +
            0.41 * broad +
            0.21 * erg * bands +
            0.055 * fine +
            ridges +
            0.15 * detail +
            0.47 * salt;
          write(
            index,
            [0.32, 0.132, 0.052],
            [1, 0.81, 0.565],
            value,
            0.012,
            0.36 + 0.23 * erg * bands + 0.17 * fine + 0.16 * detail,
            cloud * 0.4,
          );
          break;
        }
        case "hoth":
        case "ice": {
          const fissure = Math.abs(
            n(2, xx + 0.022 * n(3, u, v), yy) - 0.5 + 0.092 * (detail - 0.5),
          );
          const trench =
            (1 - smooth(0.009, 0.058, fissure)) *
            smooth(0.46, 0.61, n(1, u + 0.25, v) + 0.1 * detail);
          const creases =
            1 - smooth(0.012, 0.065, Math.abs(n(4, xx, yy) - 0.49));
          const snow =
            0.62 +
            0.24 * broad +
            0.17 * detail +
            0.3 * smooth(0.64, 0.99, pole);
          write(
            index,
            [0.08, 0.24, 0.43],
            [0.925, 0.971, 1],
            snow - 0.61 * trench - 0.16 * creases,
            0.44 + 0.4 * pole - 0.28 * trench,
            0.58 - 0.4 * trench + 0.14 * detail,
            cloud,
          );
          break;
        }
        case "endor":
        case "forest": {
          const forest = broad + 0.11 * n(2, u + 0.13, v) + 0.2 * detail;
          const ridge =
            (1 - smooth(0.01, 0.13, Math.abs(n(2, xx, yy) - 0.51))) *
            smooth(0.47, 0.67, broad);
          const breaks = smooth(0.68, 0.83, forest) * 0.19;
          const value =
            0.16 +
            0.53 * smooth(0.36, 0.83, forest) +
            0.17 * detail +
            breaks -
            0.2 * ridge;
          write(
            index,
            [0.024, 0.075, 0.034],
            [0.45, 0.57, 0.239],
            value,
            0.03,
            0.34 + 0.29 * detail + 0.35 * ridge,
            cloud * 0.71,
          );
          break;
        }
        case "naboo":
        case "temperate": {
          const plate =
            broad +
            0.15 * n(1, xx + 0.39, yy) +
            0.1 * n(2, u, v) +
            0.05 * detail;
          const shore = smooth(0.603, 0.627, plate);
          if (shore < 0.5) {
            const shelf = smooth(0.552, 0.619, plate);
            write(
              index,
              [0.024, 0.124, 0.32],
              [0.125, 0.53, 0.58],
              0.11 + 0.67 * shelf + 0.17 * detail,
              0.98,
              0.51 + 0.034 * grain,
              cloud,
            );
          } else {
            const inland = smooth(0.627, 0.79, plate);
            write(
              index,
              [0.096, 0.27, 0.116],
              [0.59, 0.66, 0.3],
              0.18 + 0.55 * inland + 0.24 * detail,
              0.022,
              0.55 + 0.26 * inland + 0.09 * detail,
              cloud,
            );
          }
          break;
        }
        case "coruscant":
        case "city": {
          const lon = u * 28;
          const lat = v * 13;
          const col = Math.floor(lon);
          const row = Math.floor(lat);
          const twist = (n(4, (col + 0.5) / 28, (row + 0.5) / 13) - 0.5) * 0.85;
          const a = lon - col - 0.5;
          const b = lat - row - 0.5;
          const gx = a + b * twist;
          const gy = b - a * twist;
          const blocks = 0.22 + 0.27 * n(3, xx, yy) + 0.41 * detail;
          const boulevards =
            1 - smooth(0.008, 0.064, Math.abs(Math.sin(Math.PI * 10 * gx)));
          const cross =
            1 - smooth(0.008, 0.071, Math.abs(Math.sin(Math.PI * 15 * gy)));
          const rings =
            1 -
            smooth(
              0.01,
              0.06,
              Math.abs(Math.sin(TAU * 3.7 * Math.hypot(a * 1.15, b))),
            );
          const loop =
            Math.max(0, rings) *
            smooth(0.1, 0.45, latitude) *
            (1 - smooth(0.35, 0.52, Math.hypot(a, b))) *
            smooth(0.35, 0.6, broad);
          const avenue =
            1 -
            smooth(
              0.009,
              0.051,
              Math.abs(
                Math.sin(Math.PI * (22 * v + 0.32 * Math.sin(TAU * u * 4))),
              ),
            );
          const meridian =
            1 -
            smooth(
              0.008,
              0.045,
              Math.abs(
                Math.sin(Math.PI * (36 * u + 0.41 * Math.sin(TAU * v * 3))),
              ),
            );
          const arteries =
            Math.max(avenue * 0.83, meridian * 0.79) * smooth(0.38, 0.6, broad);
          const grid = Math.max(
            boulevards * 0.67,
            cross * 0.65,
            loop,
            arteries,
          );
          const scatter = smooth(0.58, 0.8, n(6, u, v)) * 0.96;
          const light =
            (0.045 + 0.79 * grid + scatter) *
            (0.33 + 0.89 * smooth(0.26, 0.65, broad));
          write(
            index,
            [0.092, 0.106, 0.129],
            [0.655, 0.584, 0.473],
            blocks + 0.34 * grid + 0.25 * grain,
            light,
            blocks + 0.15 * grid,
            cloud * 0.78,
          );
          break;
        }
        case "mustafar":
        case "volcanic": {
          const lavaField = n(
            1,
            xx + 0.049 * (n(2, xx, yy) - 0.5),
            yy + 0.039 * (n(3, u, v) - 0.5),
          );
          const river = Math.abs(
            lavaField -
              0.49 +
              0.105 * (n(3, xx, yy) - 0.5) +
              0.048 * (detail - 0.5),
          );
          const flow =
            (1 - smooth(0.008, 0.05, river)) *
            smooth(0.34, 0.55, n(0, u + 0.31, v) + 0.14 * broad);
          const side = Math.abs(
            n(3, xx, yy) - 0.54 + 0.1 * (n(4, xx, yy) - 0.5),
          );
          const branches =
            (1 - smooth(0.005, 0.052, side)) *
            (1 - smooth(0.035, 0.18, river)) *
            smooth(0.28, 0.64, detail);
          const hot =
            Math.max(flow, branches * 0.84) * (0.7 + 0.3 * n(5, u, v));
          const value =
            0.095 + 0.41 * broad + 0.23 * detail + 0.12 * grain + 0.25 * flow;
          write(
            index,
            [0.025, 0.024, 0.032],
            [0.32, 0.2, 0.153],
            value,
            hot,
            0.47 + 0.22 * broad + 0.14 * detail - 0.31 * flow,
            cloud,
          );
          break;
        }
        case "gas": {
          const ripple = 0.022 * n(1, u, v) + 0.013 * broad;
          const jet =
            0.5 + 0.5 * Math.sin(TAU * (18 * (v + ripple) + 0.1 * detail));
          const folds = 0.5 + 0.5 * Math.sin(TAU * (55 * (v + 0.017 * w)));
          write(
            index,
            [0.19, 0.095, 0.073],
            [0.98, 0.74, 0.5],
            0.17 + 0.42 * jet + 0.15 * folds + 0.24 * broad,
            0.08,
            0.28 + detail * 0.32,
            cloud * 0.33,
          );
          break;
        }
        case "ocean": {
          const coast = broad + 0.19 * n(1, xx + 0.17, yy);
          const islet = smooth(0.68, 0.75, coast);
          write(
            index,
            [0.024, 0.09, 0.19],
            [0.31, 0.53, 0.58],
            0.32 * broad + 0.27 * detail + 0.35 * islet,
            0.94 - 0.88 * islet,
            0.51 + 0.06 * detail,
            cloud * 0.97,
          );
          break;
        }
        case "swamp": {
          const channels =
            1 - smooth(0.012, 0.091, Math.abs(n(1, xx, yy) - 0.56));
          write(
            index,
            [0.048, 0.1, 0.079],
            [0.37, 0.48, 0.28],
            0.17 + 0.52 * broad + 0.19 * channels,
            0.12 + 0.53 * channels,
            0.28 + 0.37 * detail,
            cloud,
          );
          break;
        }
        case "salt": {
          const rift =
            1 - smooth(0.012, 0.051, Math.abs(n(2, xx + 0.016 * w, yy) - 0.49));
          const breach = smooth(0.55, 0.73, broad) * rift;
          write(
            index,
            [0.42, 0.15, 0.13],
            [1, 0.93, 0.87],
            0.7 + 0.26 * detail - 0.64 * breach,
            0.09,
            0.56 + 0.22 * detail - 0.32 * breach,
            cloud * 0.04,
          );
          break;
        }
        default: {
          const cells = n(2, xx, yy);
          const craters =
            (1 - smooth(0.015, 0.063, Math.abs(cells - 0.44))) *
            smooth(0.2, 0.8, broad);
          write(
            index,
            [0.095, 0.09, 0.111],
            [0.53, 0.47, 0.42],
            0.24 + 0.32 * broad + 0.22 * detail + 0.17 * craters,
            0.021,
            0.41 + 0.38 * detail - 0.29 * craters,
            cloud * 0.08,
          );
        }
      }
    }
  }
  return { width, height, pixels, weather };
}

self.onmessage = ({ data }: MessageEvent<WorldLook>) => {
  const texture = terrain(data);
  self.postMessage(
    { id: data.id, texture },
    { transfer: [texture.pixels.buffer, texture.weather.buffer] },
  );
};
