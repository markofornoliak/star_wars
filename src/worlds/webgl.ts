import { PROFILES } from "./scene";
import type { Scene, Shot } from "./scene";

const vertex = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const fragment = `#version 300 es
precision highp float;
uniform vec2 viewport;
uniform vec2 pixelSize;
uniform bool transition;
struct Orbit {
  vec3 sphere;
  vec3 sun;
  vec3 twin;
  vec3 air;
  vec3 shadow;
  vec3 ash;
  vec3 fire;
  vec4 surface;
  vec4 pose;
  vec2 shift;
  int world;
};
uniform Orbit incoming, outgoing;
uniform sampler2D incomingMap, incomingAir, incomingSky;
uniform sampler2D outgoingMap, outgoingAir, outgoingSky;
out vec4 fragmentColor;
const vec3 space = vec3(5.,7.,12.) / 255.;

float shine(vec3 n, vec3 sun, float exponent) {
  return pow(max(0.,dot(n,normalize(sun + vec3(0.,0.,1.)))),exponent);
}

vec3 illuminate(vec2 xy, Orbit orbit, sampler2D ground, sampler2D weather, sampler2D sky) {
  xy.x -= orbit.shift.x;
  vec2 uv = xy / viewport;
  if (uv.x < 0. || uv.x > 1.) return space;
  vec3 stars = texture(sky, uv).rgb;
  vec2 p = vec2(xy.x - orbit.sphere.x, orbit.sphere.y - xy.y) / orbit.sphere.z;
  float r2 = dot(p,p);
  if (r2 > 1.2321) return stars;
  float r = sqrt(r2);
  vec2 edge = p / max(.001,r);
  float litRim = smoothstep(-.25,.83,dot(edge,orbit.sun.xy));
  float twinRim = 0.;
  if (orbit.world == 0) twinRim = smoothstep(-.12,.94,dot(edge,orbit.twin.xy));
  float limb = .67*litRim + .43*twinRim + .036;
  if (r2 >= 1.) {
    float scattering = exp(-(r-1.)*55.) * orbit.surface.x * limb;
    return mix(stars,orbit.air,scattering);
  }
  float z = sqrt(1.-r2);
  vec3 n = vec3(p,z);
  float x = dot(p,orbit.pose.xy);
  float y = dot(p,vec2(-orbit.pose.y,orbit.pose.x));
  vec2 ll = vec2(.5+atan(x,z)/6.283185307+orbit.pose.z,.5-asin(y)/3.141592654);
  vec4 rock = texture(ground,ll);
  vec2 haze = texture(weather, ll+vec2(.012+orbit.pose.w,0.)).rg;
  float relief = texture(weather,ll+vec2(.0028,0.)).g - texture(weather,ll-vec2(.0028,0.)).g;
  float ridges = texture(weather,ll+vec2(0.,.0028)).g - texture(weather,ll-vec2(0.,.0028)).g;
  float incidence = dot(n,orbit.sun) - relief * orbit.sun.x * .27 + ridges * orbit.sun.y * .21;
  float day = smoothstep(-.13,.14,incidence);
  float diffuse = day * (.178+.80*max(0.,incidence)) + .27*max(0.,dot(n,orbit.twin));
  float darkening = .65 + .35*sqrt(z);
  float fresnel = pow(1.-z,4.)*orbit.surface.x*(.57*litRim+.33*twinRim);
  float glint = shine(n,orbit.sun,orbit.world == 1 ? 22. : 52.)*rock.a*orbit.surface.w*day;
  float rimGlint = 0.;
  if (orbit.world == 0) {
    rimGlint = pow(1.-z,5.)*.26*
      (pow(max(0.,dot(p,normalize(orbit.sun.xy))),18.)
       +pow(max(0.,dot(p,normalize(orbit.twin.xy))),20.));
  }
  vec3 shade = orbit.world == 0 ? vec3(1.,.92,.79) : vec3(1.);
  float emission = rock.a*(orbit.world == 5 ? .68+.57*(1.-day) : 1.03*(1.-smoothstep(-.15,.42,incidence)));
  float cloudShadow = texture(weather,ll+vec2(.019+orbit.pose.w,.017)).r * orbit.surface.y;
  vec3 color = rock.rgb*(diffuse*(1.0-.18*cloudShadow)*shade+orbit.surface.z*orbit.shadow)*darkening
    +orbit.air*(fresnel+rimGlint)+glint*vec3(.79,.90,1.)+emission*orbit.fire;
  float vapor = haze.r * orbit.surface.y;
  vec3 cloud = orbit.ash*(.16+.80*max(0.,incidence))+fresnel*orbit.air;
  color = mix(color,cloud,vapor*(.68+.32*z));
  float contour = smoothstep(0.,max(fwidth(r),.001),1.-r);
  return mix(mix(stars,orbit.air,orbit.surface.x*limb),color,contour);
}

void main() {
  vec2 xy = vec2(gl_FragCoord.x,pixelSize.y-gl_FragCoord.y)*viewport/pixelSize;
  vec3 color = illuminate(xy,incoming,incomingMap,incomingAir,incomingSky);
  if (transition) {
    vec3 last = illuminate(xy,outgoing,outgoingMap,outgoingAir,outgoingSky);
    color = mix(mix(space,last,outgoing.shift.y),color,incoming.shift.y);
  }
  fragmentColor = vec4(color,1.);
}`;

interface GpuScene {
  uniforms: (name: string) => WebGLUniformLocation | null;
  scene?: Scene;
  textures: WebGLTexture[];
  unit: number;
}
const indices = ["tatooine", "hoth", "endor", "naboo", "coruscant", "mustafar"];

function program(gl: WebGL2RenderingContext) {
  const compile = (type: number, src: string) => {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw new Error(log ?? "WebGL shader compilation");
    }
    return shader;
  };
  const vert = compile(gl.VERTEX_SHADER, vertex);
  const frag = compile(gl.FRAGMENT_SHADER, fragment);
  const pipeline = gl.createProgram()!;
  gl.attachShader(pipeline, vert);
  gl.attachShader(pipeline, frag);
  gl.linkProgram(pipeline);
  gl.deleteShader(vert);
  gl.deleteShader(frag);
  if (!gl.getProgramParameter(pipeline, gl.LINK_STATUS)) {
    const log = gl.getProgramInfoLog(pipeline);
    gl.deleteProgram(pipeline);
    throw new Error(log ?? "WebGL program link");
  }
  return pipeline;
}

export class GpuRenderer {
  private gl: WebGL2RenderingContext;
  private pipeline: WebGLProgram;
  private incoming: GpuScene;
  private outgoing: GpuScene;
  private viewport: WebGLUniformLocation | null;
  private pixelSize: WebGLUniformLocation | null;
  private transition: WebGLUniformLocation | null;
  constructor(private canvas: HTMLCanvasElement) {
    const gl = canvas.getContext("webgl2", {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "high-performance",
    });
    if (!gl || gl.isContextLost()) throw new Error("WebGL 2 unavailable");
    this.gl = gl;
    const pipeline = (this.pipeline = program(gl));
    gl.useProgram(pipeline);
    const location = (name: string) => gl.getUniformLocation(pipeline, name);
    this.viewport = location("viewport");
    this.pixelSize = location("pixelSize");
    this.transition = location("transition");
    const slot = (prefix: string, unit: number): GpuScene => {
      const names = [
        "sphere",
        "sun",
        "twin",
        "air",
        "shadow",
        "ash",
        "fire",
        "surface",
        "pose",
        "shift",
        "world",
      ];
      const uniforms = new Map(
        names.map((name) => [name, location(prefix + "." + name)]),
      );
      ["Map", "Air", "Sky"].forEach((name, index) =>
        gl.uniform1i(location(prefix + name), unit + index),
      );
      return {
        unit,
        textures: [],
        uniforms: (name) => uniforms.get(name) ?? null,
      };
    };
    this.incoming = slot("incoming", 0);
    this.outgoing = slot("outgoing", 3);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  }

  resize(width: number, height: number, ratio: number) {
    this.canvas.width = Math.max(1, Math.round(width * ratio));
    this.canvas.height = Math.max(1, Math.round(height * ratio));
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    this.gl.uniform2f(this.viewport, width, height);
    this.gl.uniform2f(this.pixelSize, this.canvas.width, this.canvas.height);
  }

  private prepare(slot: GpuScene, scene: Scene) {
    const gl = this.gl;
    const p = PROFILES[scene.id];
    const { uniforms } = slot;
    const sky = scene.sky;
    const map = scene.map;
    slot.textures.forEach((texture) => gl.deleteTexture(texture));
    slot.textures = [map.pixels, map.weather, sky].map((source, index) => {
      const texture = gl.createTexture()!;
      gl.activeTexture(gl.TEXTURE0 + slot.unit + index);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (source instanceof HTMLCanvasElement) {
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          gl.RGBA,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          source,
        );
      } else {
        gl.texParameteri(
          gl.TEXTURE_2D,
          gl.TEXTURE_MIN_FILTER,
          gl.LINEAR_MIPMAP_LINEAR,
        );
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          gl.RGBA8,
          map.width,
          map.height,
          0,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          source,
        );
        gl.generateMipmap(gl.TEXTURE_2D);
      }
      return texture;
    });
    gl.uniform3fv(uniforms("sphere"), scene.sphere);
    gl.uniform3fv(uniforms("sun"), p.light);
    gl.uniform3fv(uniforms("twin"), p.fill);
    gl.uniform3fv(uniforms("air"), p.air);
    gl.uniform3fv(uniforms("shadow"), p.shade);
    gl.uniform3fv(uniforms("ash"), p.cloudTint);
    gl.uniform3fv(uniforms("fire"), p.emission);
    gl.uniform4f(
      uniforms("surface"),
      p.atmosphere,
      p.clouds,
      p.ambient,
      p.spec,
    );
    gl.uniform1i(uniforms("world"), indices.indexOf(scene.id));
    slot.scene = scene;
  }

  private drawShot(slot: GpuScene, shot: Shot, time: number) {
    const gl = this.gl;
    if (slot.scene !== shot.scene) this.prepare(slot, shot.scene);
    const tilt = PROFILES[shot.scene.id].tilt;
    gl.uniform4f(
      slot.uniforms("pose"),
      Math.cos(tilt),
      Math.sin(tilt),
      shot.angle,
      time / 480000,
    );
    gl.uniform2f(slot.uniforms("shift"), shot.offset, shot.opacity);
  }

  draw(shots: readonly Shot[], time: number) {
    this.drawShot(this.incoming, shots[shots.length - 1], time);
    this.gl.uniform1i(this.transition, Number(shots.length === 2));
    if (shots.length === 2) this.drawShot(this.outgoing, shots[0], time);
    this.gl.drawArrays(this.gl.TRIANGLES, 0, 3);
  }

  dispose() {
    this.incoming.textures.forEach((texture) => this.gl.deleteTexture(texture));
    this.outgoing.textures.forEach((texture) => this.gl.deleteTexture(texture));
    this.gl.deleteProgram(this.pipeline);
  }
}
