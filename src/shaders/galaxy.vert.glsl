attribute float aSize;
attribute float aHue;
uniform float uTime;
uniform vec3 uAccent;
varying float vHue;
varying float vDepth;

void main() {
  vec3 point = position;
  float angle = uTime * 0.018 * (0.35 + aHue * 0.65);
  float sine = sin(angle);
  float cosine = cos(angle);
  point.xz = mat2(cosine, -sine, sine, cosine) * point.xz;
  vec4 viewPosition = modelViewMatrix * vec4(point, 1.0);
  gl_Position = projectionMatrix * viewPosition;
  gl_PointSize = clamp(aSize * (180.0 / max(1.0, -viewPosition.z)), 1.0, 5.0);
  vHue = aHue;
  vDepth = clamp(1.0 - length(point) / 18.0, 0.0, 1.0);
}
