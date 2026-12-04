type WorldId =
  | "tatooine"
  | "hoth"
  | "endor"
  | "naboo"
  | "coruscant"
  | "mustafar";

export type RGB = readonly [number, number, number];
export type Vec = readonly [number, number, number];
export const TAU = Math.PI * 2;
export const clamp = (x: number) => Math.min(1, Math.max(x, 0));
export const mix = (a: number, b: number, weight: number) =>
  a + (b - a) * weight;
export function smooth(a: number, b: number, x: number) {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}
export function unit(x: number, y: number, z: number): Vec {
  const length = Math.hypot(x, y, z);
  return [x / length, y / length, z / length];
}
export function random(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export interface Profile {
  seed: number;
  center: readonly [number, number, number];
  rotation: number;
  tilt: number;
  light: Vec;
  fill: Vec;
  air: RGB;
  atmosphere: number;
  clouds: number;
  cloudTint: RGB;
  shade: RGB;
  emission: RGB;
  ambient: number;
  spec: number;
}

const noLight = [0, 0, 0] as const;
export const PROFILES: Record<WorldId, Profile> = {
  tatooine: {
    seed: 319,
    center: [0.53, 0.55, 0.365],
    rotation: 0.15,
    tilt: -0.29,
    light: unit(-0.72, 0.55, 0.5),
    fill: unit(-0.38, 0.83, 0.44),
    air: [0.95, 0.48, 0.21],
    atmosphere: 0.63,
    clouds: 0.08,
    cloudTint: [0.8, 0.53, 0.34],
    shade: [0.73, 0.42, 0.26],
    emission: noLight,
    ambient: 0.168,
    spec: 0.06,
  },
  hoth: {
    seed: 989,
    center: [0.51, 0.51, 0.374],
    rotation: -0.3,
    tilt: 0.23,
    light: unit(-0.42, 0.77, 0.5),
    fill: noLight,
    air: [0.36, 0.68, 1],
    atmosphere: 0.61,
    clouds: 0.24,
    cloudTint: [0.69, 0.84, 1],
    shade: [0.37, 0.65, 1],
    emission: noLight,
    ambient: 0.2,
    spec: 0.43,
  },
  endor: {
    seed: 1413,
    center: [0.625, 0.61, 0.364],
    rotation: 0.7,
    tilt: -0.24,
    light: unit(-0.53, 0.61, 0.59),
    fill: noLight,
    air: [0.49, 0.68, 0.5],
    atmosphere: 0.46,
    clouds: 0.22,
    cloudTint: [0.74, 0.82, 0.73],
    shade: [0.45, 0.65, 0.43],
    emission: noLight,
    ambient: 0.2,
    spec: 0.12,
  },
  naboo: {
    seed: 447,
    center: [0.512, 0.52, 0.407],
    rotation: 0.15,
    tilt: 0.24,
    light: unit(-0.66, 0.25, 0.71),
    fill: noLight,
    air: [0.26, 0.64, 1],
    atmosphere: 0.82,
    clouds: 0.78,
    cloudTint: [0.84, 0.92, 1],
    shade: [0.31, 0.59, 0.88],
    emission: noLight,
    ambient: 0.17,
    spec: 0.9,
  },
  coruscant: {
    seed: 151,
    center: [0.515, 0.52, 0.418],
    rotation: 0.17,
    tilt: -0.36,
    light: unit(-0.9, 0.27, 0.25),
    fill: noLight,
    air: [0.87, 0.58, 0.35],
    atmosphere: 0.6,
    clouds: 0.39,
    cloudTint: [0.85, 0.69, 0.52],
    shade: [0.45, 0.39, 0.39],
    emission: [1, 0.52, 0.13],
    ambient: 0.2,
    spec: 0.25,
  },
  mustafar: {
    seed: 785,
    center: [0.58, 0.56, 0.492],
    rotation: -0.1,
    tilt: 0.34,
    light: unit(-0.78, 0.53, 0.25),
    fill: noLight,
    air: [0.95, 0.25, 0.13],
    atmosphere: 0.75,
    clouds: 0.38,
    cloudTint: [0.65, 0.19, 0.12],
    shade: [0.69, 0.39, 0.33],
    emission: [1, 0.34, 0.045],
    ambient: 0.23,
    spec: 0.07,
  },
};

export function geometry(profile: Profile, width: number, height: number) {
  const [x, y, radius] = profile.center;
  const scale = Math.min(width, height);
  return [width * x, height * y, scale * radius] as const;
}

export const SKY = "#05070c";
export const transitionTime = 260;
export interface Texture {
  width: number;
  height: number;
  pixels: Uint8Array;
  weather: Uint8Array;
}
export interface Scene {
  id: string;
  profile: Profile;
  map: Texture;
  sky: HTMLCanvasElement;
  sphere: readonly [number, number, number];
}
export interface Shot {
  scene: Scene;
  offset: number;
  opacity: number;
  angle: number;
}

const variants: Record<string, WorldId> = {
  desert: "tatooine",
  ice: "hoth",
  forest: "endor",
  temperate: "naboo",
  city: "coruscant",
  volcanic: "mustafar",
  gas: "naboo",
  ocean: "naboo",
  rock: "hoth",
  swamp: "endor",
  salt: "hoth",
};

export function worldLook(id: string, planetClass = "rock") {
  if (Object.hasOwn(PROFILES, id))
    return { id, model: id, profile: PROFILES[id as WorldId], authored: true };
  const base = PROFILES[variants[planetClass] ?? "hoth"];
  let seed = 8099;
  for (const char of id) seed = Math.imul(seed, 31) + char.charCodeAt(0);
  const rng = random(seed);
  const warm = planetClass === "gas" || planetClass === "volcanic";
  const ocean = planetClass === "ocean" || planetClass === "temperate";
  const profile: Profile = {
    ...base,
    seed: Math.abs(seed),
    rotation: rng(),
    tilt: (rng() - 0.5) * 0.8,
    center: [0.43 + rng() * 0.16, 0.46 + rng() * 0.12, 0.34 + rng() * 0.125],
    light: unit(
      (rng() > 0.72 ? 1 : -1) * (0.46 + rng() * 0.4),
      0.21 + rng() * 0.54,
      0.3 + rng() * 0.42,
    ),
    air: warm ? [0.9, 0.45, 0.27] : ocean ? [0.27, 0.61, 0.92] : base.air,
    clouds:
      planetClass === "rock" || planetClass === "salt"
        ? 0.04
        : base.clouds * (0.55 + rng() * 0.63),
    atmosphere:
      planetClass === "rock" ? 0.13 : base.atmosphere * (0.73 + rng() * 0.27),
    emission:
      planetClass === "volcanic" || planetClass === "city"
        ? base.emission
        : noLight,
  };
  return { id, model: planetClass, profile, authored: false };
}
export type WorldLook = ReturnType<typeof worldLook>;
