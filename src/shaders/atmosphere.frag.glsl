uniform vec3 uAtmosphere;
varying vec3 vNormal;
void main() {
  float rim = pow(1.0 - max(dot(normalize(vNormal), vec3(0.0, 0.0, 1.0)), 0.0), 2.4);
  gl_FragColor = vec4(uAtmosphere, rim * 0.32);
}
