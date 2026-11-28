import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { QualityManager } from './quality';

gsap.registerPlugin(ScrollTrigger);

const postShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uAmount: { value: 0.0018 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uAmount;
    varying vec2 vUv;
    void main() {
      vec2 uv = vUv;
      vec2 direction = uv - 0.5;
      float aberration = uAmount * length(direction);
      vec4 source;
      source.r = texture2D(tDiffuse, uv + direction * aberration).r;
      source.g = texture2D(tDiffuse, uv).g;
      source.b = texture2D(tDiffuse, uv - direction * aberration).b;
      source.a = 1.0;
      float vignette = smoothstep(0.82, 0.19, length(direction));
      float grain = fract(sin(dot(uv * (uTime + 1.0), vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
      gl_FragColor = vec4(source.rgb * vignette + grain * 0.012, 1.0);
    }
  `,
};

export function createExperience(): void {
  const canvas = document.querySelector<HTMLCanvasElement>('#universe');
  if (!canvas || !('WebGL2RenderingContext' in window)) {
    document.documentElement.classList.add('is-lite');
    return;
  }

  const quality = new QualityManager(window.matchMedia('(max-width: 700px)').matches ? 'medium' : 'high');
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: false,
    powerPreference: 'high-performance',
    stencil: false,
    depth: true,
  });
  renderer.setPixelRatio(quality.pixelRatio);
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x05070c, 0.008);
  const camera = new THREE.PerspectiveCamera(54, window.innerWidth / window.innerHeight, 0.1, 900);
  camera.position.set(0, 0, 34);

  const starCount = Math.floor(50000 * quality.particleScale);
  const positions = new Float32Array(starCount * 3);
  const sizes = new Float32Array(starCount);
  for (let index = 0; index < starCount; index += 1) {
    const radius = 30 + Math.random() * 440;
    const theta = Math.random() * Math.PI * 2;
    const vertical = (Math.random() - 0.5) * 2;
    const offset = index * 3;
    positions[offset] = Math.cos(theta) * radius;
    positions[offset + 1] = vertical * radius * 0.48;
    positions[offset + 2] = Math.sin(theta) * radius;
    sizes[index] = 0.35 + Math.random() * 1.25;
  }
  const starGeometry = new THREE.BufferGeometry();
  starGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  starGeometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  const starMaterial = new THREE.PointsMaterial({
    color: 0xc3d9f4,
    size: 1.05,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  });
  const stars = new THREE.Points(starGeometry, starMaterial);
  scene.add(stars);

  const nebulaMaterial = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uAccent: { value: new THREE.Color('#74caff') } },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vPosition;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        vPosition = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uAccent;
      varying vec3 vNormal;
      varying vec3 vPosition;
      float hash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float noise(vec3 p) {
        vec3 i = floor(p); vec3 f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
                   mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);
      }
      void main() {
        vec3 p = normalize(vPosition) * 4.0;
        float n = noise(p + vec3(0.0, uTime * 0.018, 0.0));
        float haze = smoothstep(0.24, 0.82, n) * (0.25 + 0.75 * pow(1.0 - abs(vNormal.z), 1.6));
        vec3 colour = mix(vec3(0.035,0.07,0.14), uAccent, haze);
        gl_FragColor = vec4(colour, haze * 0.18);
      }
    `,
    transparent: true,
    side: THREE.BackSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const nebula = new THREE.Mesh(new THREE.SphereGeometry(160, 48, 32), nebulaMaterial);
  scene.add(nebula);

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight),
    0.7 * quality.bloomScale,
    0.55,
    0.18,
  );
  composer.addPass(bloom);
  const colourPass = new ShaderPass(postShader);
  composer.addPass(colourPass);
  composer.addPass(new OutputPass());

  const lenis = new Lenis({ autoRaf: false, smoothWheel: true, lerp: 0.085 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);

  const route = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 34),
    new THREE.Vector3(-3, 1, 24),
    new THREE.Vector3(0, -2, 14),
    new THREE.Vector3(5, 1, 8),
    new THREE.Vector3(0, 0, 1),
    new THREE.Vector3(-4, 2, -8),
    new THREE.Vector3(2, -1, -18),
    new THREE.Vector3(0, 0, -28),
    new THREE.Vector3(0, 0, -36),
  ]);
  let scrollProgress = 0;
  ScrollTrigger.create({
    trigger: document.body,
    start: 'top top',
    end: 'bottom bottom',
    onUpdate: (self) => { scrollProgress = self.progress; },
  });

  const resize = (): void => {
    const width = window.innerWidth;
    const height = window.innerHeight;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(quality.pixelRatio);
    renderer.setSize(width, height, false);
    composer.setSize(width, height);
    bloom.setSize(width, height);
  };
  window.addEventListener('resize', resize, { passive: true });

  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
  });
  visibility.observe(canvas);
  let visible = true;
  let previous = 0;
  let elapsed = 0;
  let frame = 0;
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let raf = 0;

  const render = (now: number): void => {
    raf = window.requestAnimationFrame(render);
    if (document.hidden || !visible) {
      previous = now;
      return;
    }
    const delta = Math.min((now - (previous || now)) / 1000, 0.05);
    previous = now;
    elapsed += delta;
    frame += 1;

    if (!motionQuery.matches) {
      const point = route.getPointAt(scrollProgress);
      camera.position.lerp(point, 1 - Math.exp(-delta * 2.4));
      camera.lookAt(0, 0, camera.position.z - 10);
      stars.rotation.y += delta * 0.003;
      nebula.rotation.y += delta * 0.0015;
    }
    nebulaMaterial.uniforms.uTime.value = elapsed;
    const accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();
    nebulaMaterial.uniforms.uAccent.value.set(accent || '#74caff');
    colourPass.uniforms.uTime.value = elapsed;
    if (quality.sample(delta)) resize();

    if (location.search.includes('debug') && frame % 20 === 0) {
      document.documentElement.dataset.fps = String(Math.round(1 / Math.max(delta, 0.001)));
      document.documentElement.dataset.drawCalls = String(renderer.info.render.calls);
    }
    composer.render();
  };
  raf = window.requestAnimationFrame(render);

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) previous = performance.now();
  });

  window.addEventListener('pagehide', () => {
    window.cancelAnimationFrame(raf);
    visibility.disconnect();
    lenis.destroy();
    gsap.ticker.remove((time) => lenis.raf(time * 1000));
    window.removeEventListener('resize', resize);
    starGeometry.dispose();
    starMaterial.dispose();
    nebula.geometry.dispose();
    nebulaMaterial.dispose();
    composer.dispose();
    renderer.dispose();
  }, { once: true });
}
