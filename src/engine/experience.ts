import {
  ACESFilmicToneMapping, AdditiveBlending, BackSide, BufferAttribute, BufferGeometry,
  Color, CatmullRomCurve3, FogExp2, Mesh, PerspectiveCamera, Points, PointsMaterial,
  Scene, ShaderMaterial, SphereGeometry, SRGBColorSpace, Vector2, Vector3, WebGLRenderer,
} from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import nebulaFragment from '../shaders/nebula.frag.glsl?raw';
import nebulaVertex from '../shaders/nebula.vert.glsl?raw';
import { createGalaxyScene } from '../scenes/galaxy';
import { createPlanetScene } from '../scenes/planets';
import { createHangarScene } from '../scenes/hangar';
import { createCanvasFallback, type FallbackController } from './fallback';
import { QualityManager, type QualityPreference } from './quality';

gsap.registerPlugin(ScrollTrigger);

const postShader = {
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uAmount: { value: 0.0018 } },
  vertexShader: `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uAmount;
    varying vec2 vUv;
    void main() {
      vec2 direction = vUv - 0.5;
      float aberration = uAmount * length(direction);
      vec3 colour = vec3(
        texture2D(tDiffuse, vUv + direction * aberration).r,
        texture2D(tDiffuse, vUv).g,
        texture2D(tDiffuse, vUv - direction * aberration).b
      );
      float vignette = smoothstep(0.82, 0.19, length(direction));
      float grain = fract(sin(dot(vUv * (uTime + 1.0), vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
      gl_FragColor = vec4(colour * vignette + grain * 0.012, 1.0);
    }
  `,
};

export function createExperience(): void {
  const canvas = document.querySelector<HTMLCanvasElement>('#universe');
  const root = document.documentElement;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const query = new URLSearchParams(window.location.search);
  const liteRequested = query.has('lite');
  const testMode = query.has('test');
  const startFallback = (): FallbackController => createCanvasFallback();

  if (liteRequested || reducedMotion || !canvas) {
    startFallback();
    return;
  }
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    antialias: false,
    powerPreference: 'high-performance',
    stencil: false,
    depth: true,
    preserveDrawingBuffer: testMode,
  });
  if (!gl) {
    startFallback();
    return;
  }

  const mobile = window.matchMedia('(max-width: 700px)').matches;
  const requestedQuality = root.dataset.quality === 'low' || root.dataset.quality === 'high' ? root.dataset.quality : 'auto';
  const quality = new QualityManager(testMode ? 'low' : requestedQuality as QualityPreference, mobile);
  let renderer: WebGLRenderer;

  try {
    renderer = new WebGLRenderer({
      canvas, context: gl, alpha: true, antialias: false, powerPreference: 'high-performance', stencil: false, depth: true,
    });
  } catch {
    startFallback();
    return;
  }

  renderer.setPixelRatio(quality.pixelRatio);
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const scene = new Scene();
  scene.fog = new FogExp2(0x05070c, 0.008);
  const camera = new PerspectiveCamera(54, window.innerWidth / window.innerHeight, 0.1, 900);
  camera.position.set(0, 0, 34);

  const starCount = Math.floor(50000 * quality.particleScale);
  const positions = new Float32Array(starCount * 3);
  for (let index = 0; index < starCount; index += 1) {
    const radius = 30 + Math.random() * 440;
    const theta = Math.random() * Math.PI * 2;
    const vertical = (Math.random() - 0.5) * 2;
    const offset = index * 3;
    positions[offset] = Math.cos(theta) * radius;
    positions[offset + 1] = vertical * radius * 0.48;
    positions[offset + 2] = Math.sin(theta) * radius;
  }
  const starGeometry = new BufferGeometry();
  starGeometry.setAttribute('position', new BufferAttribute(positions, 3));
  const starMaterial = new PointsMaterial({
    color: 0xc3d9f4, size: 1.05, sizeAttenuation: true, transparent: true, opacity: 0.85, depthWrite: false,
  });
  const stars = new Points(starGeometry, starMaterial);
  scene.add(stars);

  const initialAccent = getComputedStyle(root).getPropertyValue('--accent').trim() || '#74caff';
  const nebulaMaterial = new ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uAccent: { value: new Color(initialAccent) } },
    vertexShader: nebulaVertex,
    fragmentShader: nebulaFragment,
    transparent: true,
    side: BackSide,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  const nebula = new Mesh(new SphereGeometry(160, 48, 32), nebulaMaterial);
  scene.add(nebula);

  const galaxy = testMode
    ? {
        isFlying: false,
        cameraTarget: new Vector3(),
        update: (_delta: number, _elapsed: number): void => {},
        resize: (): void => {},
        cancelFlight: (): void => {},
        dispose: (): void => {},
        setAccent: (_colour: string): void => {},
        setParticleScale: (_scale: number): void => {},
      }
    : createGalaxyScene(scene, camera, quality.particleScale);
  const planets = testMode
    ? {
        update: (_delta: number, _elapsed: number): void => {},
        resize: (): void => {},
        dispose: (): void => {},
        setAccent: (_colour: string): void => {},
      }
    : createPlanetScene(scene);
  const hangar = testMode
    ? {
        isActive: false,
        update: (_delta: number): void => {},
        resize: (): void => {},
        dispose: (): void => {},
      }
    : createHangarScene(scene, camera, renderer);
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(
    new Vector2(window.innerWidth, window.innerHeight), 0.7 * quality.bloomScale, 0.55, 0.18,
  );
  composer.addPass(bloom);
  const colourPass = new ShaderPass(postShader);
  composer.addPass(colourPass);
  composer.addPass(new OutputPass());

  const lenis = new Lenis({ autoRaf: false, smoothWheel: true, lerp: 0.085 });
  lenis.on('scroll', ScrollTrigger.update);
  const lenisTicker = (time: number): void => lenis.raf(time * 1000);
  gsap.ticker.add(lenisTicker);
  gsap.ticker.lagSmoothing(0);

  const route = new CatmullRomCurve3([
    new Vector3(0, 0, 34), new Vector3(-3, 1, 24), new Vector3(0, -2, 14),
    new Vector3(5, 1, 8), new Vector3(0, 0, 1), new Vector3(-4, 2, -8),
    new Vector3(2, -1, -18), new Vector3(0, 0, -28), new Vector3(0, 0, -36),
  ]);

  let scrollProgress = 0;
  ScrollTrigger.create({
    trigger: document.body,
    start: 'top top',
    end: 'bottom bottom',
    onUpdate: (self) => {
      if (Math.abs(self.progress - scrollProgress) > 0.001) galaxy.cancelFlight();
      scrollProgress = self.progress;
    },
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
    galaxy.resize();
    planets.resize();
    hangar.resize();
  };
  window.addEventListener('resize', resize, { passive: true });

  const handleAccent = (event: Event): void => {
    const colour = (event as CustomEvent<string>).detail || '#74caff';
    nebulaMaterial.uniforms.uAccent.value.set(colour);
    galaxy.setAccent(colour);
    planets.setAccent(colour);
  };
  const handleQuality = (event: Event): void => {
    const preference = (event as CustomEvent<QualityPreference>).detail;
    if (quality.setPreference(preference, mobile)) {
      galaxy.setParticleScale(quality.particleScale);
      bloom.strength = 0.7 * quality.bloomScale;
      resize();
    }
  };
  document.addEventListener('navigator-accent-change', handleAccent);
  document.addEventListener('navigator-quality-change', handleQuality);

  let visible = true;
  let previous = 0;
  let elapsed = 0;
  let frame = 0;
  let fpsFrames = 0;
  let fpsElapsed = 0;
  let measuredFps = 0;
  let raf = 0;
  const debug = new URLSearchParams(window.location.search).has('debug');
  let debugPanel: HTMLElement | null = null;

  if (debug) {
    debugPanel = document.createElement('pre');
    debugPanel.id = 'debug-panel';
    debugPanel.setAttribute('aria-live', 'off');
    debugPanel.textContent = 'GALACTIC DIAGNOSTICS / INITIALISING';
    document.body.append(debugPanel);
  }

  let scheduleRender: () => void = () => {};
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) scheduleRender();
    else if (raf) {
      window.cancelAnimationFrame(raf);
      raf = 0;
    }
  });
  visibility.observe(canvas);

  const render = (now: number): void => {
    raf = 0;
    if (document.hidden || !visible) return;
    const delta = Math.min((now - (previous || now)) / 1000, 0.05);
    previous = now;
    elapsed += delta;
    frame += 1;
    fpsFrames += 1;
    fpsElapsed += delta;

    if (!hangar.isActive && !galaxy.isFlying) {
      const point = route.getPointAt(scrollProgress);
      camera.position.lerp(point, 1 - Math.exp(-delta * 2.4));
      camera.lookAt(0, 0, camera.position.z - 10);
    } else if (galaxy.isFlying && !hangar.isActive) {
      camera.lookAt(galaxy.cameraTarget);
    }
    stars.rotation.y += delta * 0.003;
    nebula.rotation.y += delta * 0.0015;
    nebulaMaterial.uniforms.uTime.value = elapsed;
    colourPass.uniforms.uTime.value = elapsed;
    galaxy.update(delta, elapsed);
    planets.update(delta, elapsed);
    hangar.update(delta);

    if (quality.sample(delta)) {
      galaxy.setParticleScale(quality.particleScale);
      bloom.strength = 0.7 * quality.bloomScale;
      resize();
    }

    if (fpsElapsed >= 1) {
      measuredFps = Math.round(fpsFrames / fpsElapsed);
      fpsFrames = 0;
      fpsElapsed = 0;
    }
    if (debug && frame % 20 === 0 && debugPanel) {
      debugPanel.textContent = [
        'GALACTIC DIAGNOSTICS',
        'FPS       ' + measuredFps,
        'QUALITY   ' + quality.current.toUpperCase() + ' / ' + quality.mode.toUpperCase(),
        'DRAWS     ' + renderer.info.render.calls,
        'TRIANGLES ' + renderer.info.render.triangles.toLocaleString(),
        'GEOMETRIES ' + renderer.info.memory.geometries,
      ].join('\n');
    }

    composer.render();
    if (testMode && canvas.dataset.rendered !== 'true') canvas.dataset.rendered = 'true';
    scheduleRender();
  };

  scheduleRender = (): void => {
    if (!document.hidden && visible && raf === 0) raf = window.requestAnimationFrame(render);
  };

  const handleVisibility = (): void => {
    if (document.hidden) {
      if (raf) window.cancelAnimationFrame(raf);
      raf = 0;
      gsap.ticker.sleep();
    } else {
      previous = 0;
      gsap.ticker.wake();
      scheduleRender();
    }
  };
  document.addEventListener('visibilitychange', handleVisibility);
  scheduleRender();

  window.addEventListener('pagehide', () => {
    if (raf) window.cancelAnimationFrame(raf);
    visibility.disconnect();
    lenis.destroy();
    gsap.ticker.remove(lenisTicker);
    document.removeEventListener('visibilitychange', handleVisibility);
    document.removeEventListener('navigator-accent-change', handleAccent);
    document.removeEventListener('navigator-quality-change', handleQuality);
    window.removeEventListener('resize', resize);
    galaxy.dispose();
    planets.dispose();
    hangar.dispose();
    starGeometry.dispose();
    starMaterial.dispose();
    nebula.geometry.dispose();
    nebulaMaterial.dispose();
    composer.dispose();
    renderer.dispose();
    debugPanel?.remove();
  }, { once: true });
}
