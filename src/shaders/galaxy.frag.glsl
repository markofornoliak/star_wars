uniform float uTime;
uniform vec3 uAccent;
varying float vHue;
varying float vDepth;

void main() {
  vec2 point = gl_PointCoord - 0.5;
  float radius = length(point);
  float glow = smoothstep(0.5, 0.05, radius);
  float core = smoothstep(0.34, 0.02, radius) * vDepth;
  vec3 armColour = mix(vec3(0.26, 0.38, 0.58), uAccent, 0.22 + vHue * 0.55);
  vec3 colour = mix(armColour, vec3(1.0, 0.91, 0.72), core);
  float alpha = glow * (0.055 + 0.12 * vDepth);
  gl_FragColor = vec4(colour, alpha);
}
