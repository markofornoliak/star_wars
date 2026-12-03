uniform float uTime;
uniform vec3 uAccent;
varying vec3 vNormal;
varying vec3 vPosition;

float hash(vec3 point) {
  return fract(sin(dot(point, vec3(127.1, 311.7, 74.7))) * 43758.5453);
}

float noise(vec3 point) {
  vec3 cell = floor(point);
  vec3 local = fract(point);
  local = local * local * (3.0 - 2.0 * local);
  float lower = mix(
    mix(hash(cell), hash(cell + vec3(1.0, 0.0, 0.0)), local.x),
    mix(hash(cell + vec3(0.0, 1.0, 0.0)), hash(cell + vec3(1.0, 1.0, 0.0)), local.x),
    local.y
  );
  float upper = mix(
    mix(hash(cell + vec3(0.0, 0.0, 1.0)), hash(cell + vec3(1.0, 0.0, 1.0)), local.x),
    mix(hash(cell + vec3(0.0, 1.0, 1.0)), hash(cell + vec3(1.0, 1.0, 1.0)), local.x),
    local.y
  );
  return mix(lower, upper, local.z);
}

void main() {
  vec3 point = normalize(vPosition) * 4.0;
  float field = noise(point + vec3(0.0, uTime * 0.018, 0.0));
  float haze = smoothstep(0.24, 0.82, field)
    * (0.25 + 0.75 * pow(1.0 - abs(vNormal.z), 1.6));
  vec3 colour = mix(vec3(0.035, 0.07, 0.14), uAccent, haze);
  gl_FragColor = vec4(colour, haze * 0.045);
}
