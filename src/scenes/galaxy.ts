import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  Points,
  ShaderMaterial,
  Vector3,
  type PerspectiveCamera,
  type Scene,
} from 'three';
import { gsap } from 'gsap';
import vertexShader from '../shaders/galaxy.vert.glsl?raw';
import fragmentShader from '../shaders/galaxy.frag.glsl?raw';
import { SYSTEMS, type SystemRecord } from '../data/systems';

export interface GalaxySceneController {
  readonly isFlying: boolean;
  readonly cameraTarget: Vector3;
  update(delta: number, elapsed: number): void;
  setAccent(colour: string): void;
  setParticleScale(scale: number): void;
  resize(): void;
  cancelFlight(): void;
  dispose(): void;
}

export function createGalaxyScene(scene: Scene, camera: PerspectiveCamera, particleScale = 1): GalaxySceneController {
  const group = new Group();
  group.position.set(0, -3, -23);
  group.visible = false;
  const count = 18000;
  const particleLimit = window.innerWidth < 700 ? 0.4 : 1;
  const positions = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const hues = new Float32Array(count);
  for (let index = 0; index < count; index += 1) {
    const radius = Math.pow(Math.random(), 0.72) * 13.5;
    const arm = Math.floor(Math.random() * 5);
    const angle = (arm / 5) * Math.PI * 2 + radius * 0.34 + (Math.random() - 0.5) * 0.42;
    const offset = index * 3;
    positions[offset] = Math.cos(angle) * radius + (Math.random() - 0.5) * radius * 0.1;
    positions[offset + 1] = (Math.random() - 0.5) * (0.25 + radius * 0.035);
    positions[offset + 2] = Math.sin(angle) * radius + (Math.random() - 0.5) * radius * 0.1;
    sizes[index] = 0.5 + Math.random() * 1.5;
    hues[index] = Math.random();
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(positions, 3));
  geometry.setAttribute('aSize', new BufferAttribute(sizes, 1));
  geometry.setAttribute('aHue', new BufferAttribute(hues, 1));
  const material = new ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uAccent: { value: new Color('#74caff') } },
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  geometry.setDrawRange(0, Math.floor(count * Math.min(particleScale, particleLimit)));
  const points = new Points(geometry, material);
  group.add(points);
  scene.add(group);

  const cameraTarget = new Vector3(0, -3, -23);
  let isFlying = false;
  const buttons = [...document.querySelectorAll<HTMLButtonElement>('.system-button')];
  const clickHandlers = new Map<HTMLButtonElement, () => void>();

  const select = (record: SystemRecord, button: HTMLButtonElement): void => {
    buttons.forEach((item) => item.classList.toggle('is-selected', item === button));
    const destination = group.localToWorld(new Vector3(...record.position));
    const detail = document.querySelector<HTMLElement>('#system-detail');
    if (detail) detail.textContent = `BEACON LOCKED // ${record.name.toUpperCase()} // ${record.detail}`;
    isFlying = true;
    const cameraPosition = new Vector3(destination.x * 0.45, destination.y + 5.2, destination.z + 19);
    gsap.killTweensOf(camera.position);
    gsap.killTweensOf(cameraTarget);
    gsap.to(camera.position, {
      x: cameraPosition.x, y: cameraPosition.y, z: cameraPosition.z,
      duration: 1.55, ease: 'expo.out',
    });
    gsap.to(cameraTarget, {
      x: destination.x, y: destination.y, z: destination.z,
      duration: 1.4, ease: 'expo.out',
    });
  };

  for (const button of buttons) {
    const handler = (): void => {
      const record = SYSTEMS.find((item) => item.id === button.dataset.system);
      if (record) select(record, button);
    };
    clickHandlers.set(button, handler);
    button.addEventListener('click', handler);
  }

  return {
    get isFlying() { return isFlying; },
    cameraTarget,
    update(delta, elapsed) {
      const rect = document.getElementById('galaxy')?.getBoundingClientRect();
      group.visible = Boolean(rect && rect.top < innerHeight * 0.55 && rect.bottom > innerHeight * 0.45);
      if (!group.visible) return;
      group.rotation.y += delta * 0.012;
      material.uniforms.uTime.value = elapsed;

    },
    setAccent(colour) {
      material.uniforms.uAccent.value.set(colour);
    },
    setParticleScale(scale) {
      geometry.setDrawRange(0, Math.floor(count * Math.min(scale, particleLimit)));
    },
    resize() {},
    cancelFlight() {
      isFlying = false;
      gsap.killTweensOf(camera.position);
      gsap.killTweensOf(cameraTarget);
    },
    dispose() {
      buttons.forEach((button) => {
        const handler = clickHandlers.get(button);
        if (handler) button.removeEventListener('click', handler);
      });
      scene.remove(group);
      geometry.dispose();
      material.dispose();
    },
  };
}
