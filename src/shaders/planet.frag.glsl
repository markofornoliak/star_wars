uniform float uTime;
uniform float uSeed;
uniform float uKind;
uniform vec3 uLow;
uniform vec3 uMid;
uniform vec3 uHigh;
uniform vec3 uAccent;
varying vec3 vPosition;
varying vec3 vNormal;

float hash(vec3 p) {
  return fract(sin(dot(p, vec3(127.1, 311.7, 74.7)) + uSeed) * 43758.5453);
}
float noise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = mix(hash(i), hash(i + vec3(1.0,0.0,0.0)), f.x);
  float b = mix(hash(i + vec3(0.0,1.0,0.0)), hash(i + vec3(1.0,1.0,0.0)), f.x);
  float c = mix(hash(i + vec3(0.0,0.0,1.0)), hash(i + vec3(1.0,0.0,1.0)), f.x);
  float d = mix(hash(i + vec3(0.0,1.0,1.0)), hash(i + vec3(1.0,1.0,1.0)), f.x);
  return mix(mix(a,b,f.y), mix(c,d,f.y), f.z);
}
float fbm(vec3 p) {
  float value = 0.0;
  float amplitude = 0.5;
  for (int octave = 0; octave < 4; octave++) {
    value += noise(p) * amplitude;
    p *= 2.03;
    amplitude *= 0.5;
  }
  return value;
}
void main() {
  vec3 p = normalize(vPosition);
  float continent = fbm(p * 5.2 + vec3(uSeed));
  float detail = fbm(p * 19.0 + vec3(uSeed * 2.7));
  float pattern = continent;
  if (uKind == 1.0) {
    pattern = 0.5 + 0.5 * sin(p.y * 36.0 + detail * 9.0);
  } else if (uKind == 2.0) {
    pattern = smoothstep(0.34, 0.8, continent + detail * 0.22);
  } else if (uKind == 3.0) {
    pattern = smoothstep(0.36, 0.74, continent + detail * 0.38);
  } else if (uKind == 4.0) {
    pattern = smoothstep(0.28, 0.7, continent);
  } else if (uKind == 5.0) {
    float grid = step(0.89, fract(p.x * 64.0 + detail * 4.0)) * step(0.83, fract(p.y * 62.0));
    pattern = mix(continent, 1.0, grid * 0.75);
  } else if (uKind == 6.0) {
    float crack = smoothstep(0.69, 0.76, detail + continent * 0.2);
    pattern = mix(continent * 0.35, 1.0, crack);
  }
  vec3 base = mix(uLow, uMid, smoothstep(0.16, 0.65, pattern));
  base = mix(base, uHigh, smoothstep(0.62, 0.94, detail));
  if (uKind == 5.0) {
    float lights = step(0.73, fbm(p * 54.0 + uSeed));
    base = mix(base, uHigh * 1.6, lights * 0.9);
  }
  if (uKind == 6.0) {
    float lava = smoothstep(0.7, 0.83, detail + continent * 0.2);
    base = mix(base, uHigh * 1.45, lava);
  }
  float light = 0.28 + 0.72 * max(dot(normalize(vNormal), normalize(vec3(0.45, 0.55, 1.0))), 0.0);
  float rim = pow(1.0 - max(dot(normalize(vNormal), vec3(0.0, 0.0, 1.0)), 0.0), 2.7);
  vec3 colour = base * light + uAccent * rim * 0.08;
  gl_FragColor = vec4(colour, 1.0);
}
