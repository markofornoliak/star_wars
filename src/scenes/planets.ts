import {
  AdditiveBlending,
  Color,
  Group,
  Mesh,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
  type Scene,
} from 'three';
import { gsap } from 'gsap';
import { PLANETS, type PlanetRecord } from '../data/planets';
import atmosphereFragment from '../shaders/atmosphere.frag.glsl?raw';
import atmosphereVertex from '../shaders/atmosphere.vert.glsl?raw';
import planetFragment from '../shaders/planet.frag.glsl?raw';
import planetVertex from '../shaders/planet.vert.glsl?raw';

export interface PlanetSceneController {
  update(delta: number, elapsed: number): void;
  setAccent(colour: string): void;
  resize(): void;
  dispose(): void;
}

export function createPlanetScene(scene: Scene): PlanetSceneController {
  const group = new Group();
  group.position.set(0, 0, -18);
  group.visible = false;
  const meshes = new Map<string, Mesh>();
  const materials: ShaderMaterial[] = [];
  const cards = [...document.querySelectorAll<HTMLElement>('.planet-card[data-planet]')];
  const handlers = new Map<HTMLElement, (event: Event) => void>();
  const localPositions = new Map<string, number>();

  PLANETS.forEach((planet, index) => {
    const x = (index - 2.5) * 7.4;
    localPositions.set(planet.id, x);
    const geometry = new SphereGeometry(4.0, 72, 56);
    const material = new ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uSeed: { value: index * 13.7 + 4.1 },
        uKind: { value: planet.kind },
        uLow: { value: new Color(planet.palette[0]) },
        uMid: { value: new Color(planet.palette[1]) },
        uHigh: { value: new Color(planet.palette[2]) },
        uAccent: { value: new Color('#74caff') },
      },
      vertexShader: planetVertex,
      fragmentShader: planetFragment,
    });
    const mesh = new Mesh(geometry, material);
    mesh.position.set(x, index % 2 === 0 ? 0.25 : -0.25, 0);
    group.add(mesh);
    meshes.set(planet.id, mesh);
    materials.push(material);

    const atmosphere = new Mesh(
      new SphereGeometry(4.13, 48, 40),
      new ShaderMaterial({
        uniforms: { uAtmosphere: { value: new Color(planet.palette[2]) } },
        vertexShader: atmosphereVertex,
        fragmentShader: atmosphereFragment,
        transparent: true,
        blending: AdditiveBlending,
        depthWrite: false,
        side: 1,
      }),
    );
    atmosphere.position.copy(mesh.position);
    group.add(atmosphere);
    materials.push(atmosphere.material as ShaderMaterial);
  });

  scene.add(group);

  const updateInfo = (planet: PlanetRecord): void => {
    const classification = document.querySelector<HTMLElement>('#planet-class');
    const name = document.querySelector<HTMLElement>('#planet-name');
    const description = document.querySelector<HTMLElement>('#planet-description');
    const facts = document.querySelector<HTMLElement>('#planet-facts');
    if (classification) classification.textContent = planet.classification;
    if (name) name.textContent = planet.name;
    if (description) description.textContent = planet.description;
    if (facts) facts.innerHTML = planet.facts.map((fact) => `<li>${fact}</li>`).join('');
  };

  const select = (planet: PlanetRecord): void => {
    const x = localPositions.get(planet.id) ?? 0;
    gsap.killTweensOf(group.position);
    gsap.to(group.position, { x: -x, duration: 1.15, ease: 'expo.out' });
    cards.forEach((card) => {
      const active = card.dataset.planet === planet.id;
      card.classList.toggle('is-selected', active);
      card.setAttribute('aria-pressed', String(active));
    });
    updateInfo(planet);
  };

  for (const card of cards) {
    const activate = (event: Event): void => {
      if (event instanceof KeyboardEvent && event.key !== 'Enter' && event.key !== ' ') return;
      if (event instanceof KeyboardEvent) event.preventDefault();
      const planet = PLANETS.find((item) => item.id === card.dataset.planet);
      if (planet) select(planet);
    };
    handlers.set(card, activate);
    card.addEventListener('click', activate);
    card.addEventListener('keydown', activate);
  }

  const observer = new IntersectionObserver(([entry]) => {
    group.visible = entry.isIntersecting;
  }, { threshold: 0.12 });
  const section = document.querySelector('#worlds');
  if (section) observer.observe(section);
  select(PLANETS[0]);

  return {
    update(delta, elapsed) {
      meshes.forEach((mesh) => { mesh.rotation.y += delta * 0.045; });
      materials.forEach((material) => {
        if (material.uniforms.uTime) material.uniforms.uTime.value = elapsed;
        if (material.uniforms.uAccent) {

        }
      });
    },
    setAccent(colour) {
      materials.forEach((material) => {
        if (material.uniforms.uAccent) material.uniforms.uAccent.value.set(colour);
      });
    },
    resize() {},
    dispose() {
      observer.disconnect();
      cards.forEach((card) => {
        const handler = handlers.get(card);
        if (!handler) return;
        card.removeEventListener('click', handler);
        card.removeEventListener('keydown', handler);
      });
      scene.remove(group);
      group.traverse((object) => {
        if (object instanceof Mesh) object.geometry.dispose();
      });
      materials.forEach((material) => material.dispose());
    },
  };
}

export function planetLookAtTarget(): Vector3 {
  return new Vector3(0, 0, -18);
}
