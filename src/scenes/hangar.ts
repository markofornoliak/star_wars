import {
  BoxGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  PMREMGenerator,
  Scene,
  Shape,
  SphereGeometry,
  Vector3,
  type PerspectiveCamera,
  type WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

interface CraftRecord {
  id: string;
  name: string;
  flightClass: string;
  description: string;
  crew: string;
  drive: string;
  role: string;
  colour: number;
  wings: number;
  engines: number;
}

const CRAFT: CraftRecord[] = [
  { id: 'wraith', name: 'WRAITH INTERCEPTOR', flightClass: 'FLIGHT CLASS / 07-A', description: 'A compact long-range scout built for deep reconnaissance and rapid course changes.', crew: '01', drive: 'ION / IX', role: 'SCOUT', colour: 0x9caec2, wings: 1, engines: 2 },
  { id: 'courier', name: 'MERIDIAN COURIER', flightClass: 'FLIGHT CLASS / 12-C', description: 'A fast diplomatic runner with a protected cabin and modular cargo spine.', crew: '02', drive: 'PULSE / IV', role: 'COURIER', colour: 0x9eaeab, wings: 2, engines: 2 },
  { id: 'interceptor', name: 'KITE INTERCEPTOR', flightClass: 'FLIGHT CLASS / 03-R', description: 'An agile pursuit craft with split stabilisers and a high-output twin drive.', crew: '01', drive: 'ION / XII', role: 'PURSUIT', colour: 0xaca1bc, wings: 3, engines: 4 },
  { id: 'bastion', name: 'BASTION HEAVY', flightClass: 'FLIGHT CLASS / 18-H', description: 'A reinforced escort vessel designed to protect convoys through unstable corridors.', crew: '04', drive: 'DUAL / V', role: 'ESCORT', colour: 0xb9a68b, wings: 4, engines: 4 },
];

export interface HangarController {
  readonly isActive: boolean;
  update(delta: number): void;
  resize(): void;
  dispose(): void;
}

function wingGeometry(span: number): ExtrudeGeometry {
  const shape = new Shape();
  shape.moveTo(-0.65, -0.5);
  shape.lineTo(span, -1.2);
  shape.lineTo(span * 0.72, 0.25);
  shape.lineTo(0.1, 1.25);
  shape.lineTo(-0.65, 0.5);
  shape.closePath();
  return new ExtrudeGeometry(shape, { depth: 0.16, bevelEnabled: true, bevelSegments: 2, bevelSize: 0.08, bevelThickness: 0.05 });
}

function createCraft(record: CraftRecord, engineMaterial: MeshStandardMaterial): Group {
  const craft = new Group();
  const hull = new MeshStandardMaterial({ color: record.colour, metalness: 0.82, roughness: 0.32, envMapIntensity: 1.15 });
  const trim = new MeshStandardMaterial({ color: 0x233349, metalness: 0.75, roughness: 0.42 });
  const glass = new MeshStandardMaterial({ color: 0x70b9d4, metalness: 0.3, roughness: 0.12, emissive: 0x123c58, emissiveIntensity: 0.4 });
  const fuselage = new Mesh(new CylinderGeometry(0.65, 1.05, 5.2, 10, 1), hull);
  fuselage.rotation.x = Math.PI / 2;
  fuselage.position.z = -0.1;
  craft.add(fuselage);

  const nose = new Mesh(new ConeGeometry(0.68, 2.2, 10), hull);
  nose.rotation.x = Math.PI / 2;
  nose.position.z = 3.5;
  craft.add(nose);
  const cockpit = new Mesh(new SphereGeometry(0.72, 20, 16), glass);
  cockpit.scale.set(0.78, 0.5, 1.08);
  cockpit.position.set(0, 0.7, 1.0);
  craft.add(cockpit);

  const wingSpan = 2.2 + record.wings * 0.42;
  for (const direction of [-1, 1]) {
    const wing = new Mesh(wingGeometry(wingSpan), hull);
    wing.position.set(direction * 0.72, -0.05, -0.45);
    wing.scale.x = direction;
    craft.add(wing);
    const fin = new Mesh(new BoxGeometry(0.14, 0.95, 1.2), trim);
    fin.position.set(direction * (wingSpan + 0.1), 0.22, -0.2);
    fin.rotation.z = direction * -0.18;
    craft.add(fin);
  }

  const engineCount = record.engines;
  for (let index = 0; index < engineCount; index += 1) {
    const side = engineCount === 2 ? (index === 0 ? -1 : 1) : (index % 2 === 0 ? -1 : 1);
    const row = engineCount === 2 ? 0 : (index < 2 ? -0.55 : 0.55);
    const position = new Vector3(side * (engineCount === 2 ? 0.9 : 1.25), row, -2.72);
    const nozzle = new Mesh(new CylinderGeometry(0.27, 0.38, 0.72, 12), trim);
    nozzle.rotation.x = Math.PI / 2;
    nozzle.position.copy(position);
    craft.add(nozzle);
    const glow = new Mesh(new SphereGeometry(0.23, 12, 10), engineMaterial);
    glow.scale.set(0.82, 0.82, 1.35);
    glow.position.copy(position).z -= 0.38;
    craft.add(glow);
  }

  const dorsal = new Mesh(new BoxGeometry(0.22, 0.5, 2.1), trim);
  dorsal.position.set(0, 0.75, -0.15);
  craft.add(dorsal);
  craft.rotation.y = Math.PI * 0.08;
  return craft;
}

export function createHangarScene(
  scene: Scene,
  camera: PerspectiveCamera,
  renderer: WebGLRenderer,
): HangarController {
  const environment = new RoomEnvironment(renderer);
  const pmrem = new PMREMGenerator(renderer);
  const environmentTarget = pmrem.fromScene(environment, 0.04);
  const previousEnvironment = scene.environment;
  scene.environment = environmentTarget.texture;
  environment.dispose();
  pmrem.dispose();

  const group = new Group();
  const engineMaterial = new MeshStandardMaterial({
    color: 0x8be4ff,
    emissive: new Color(0x2388bc),
    emissiveIntensity: 2.4,
    metalness: 0.2,
    roughness: 0.25,
  });
  const craftGroups = new Map<string, Group>();
  CRAFT.forEach((record, index) => {
    const craft = createCraft(record, engineMaterial);
    craft.visible = index === 0;
    group.add(craft);
    craftGroups.set(record.id, craft);
  });
  scene.add(group);

  const viewport = document.querySelector<HTMLElement>('#ship-viewport');
  const section = document.querySelector<HTMLElement>('#hangar');
  const controls = viewport ? new OrbitControls(camera, viewport) : null;
  if (controls) {
    controls.target.set(0, 0, 0);
    controls.enableDamping = true;
    controls.dampingFactor = 0.065;
    controls.minDistance = 10;
    controls.maxDistance = 34;
    controls.rotateSpeed = 0.6;
    controls.zoomSpeed = 0.8;
    controls.panSpeed = 0.45;
    controls.enabled = false;
    controls.update();
  }

  const title = document.querySelector<HTMLElement>('#ship-name');
  const flightClass = document.querySelector<HTMLElement>('#ship-class');
  const description = document.querySelector<HTMLElement>('#ship-description');
  const specs = document.querySelector<HTMLElement>('#ship-specs');
  const annotation = document.querySelector<HTMLElement>('#ship-annotation');
  const choiceButtons = [...document.querySelectorAll<HTMLButtonElement>('.ship-choice')];
  let selected = 'wraith';
  let active = false;
  let previousActive = false;
  const hotspotCopy: Record<string, string> = {
    drive: 'ION DRIVE / Twin exhaust assemblies direct thrust along the central flight axis.',
    frame: 'AEROSPACE FRAME / Lightweight plated alloy transfers stress into the swept wings.',
    cockpit: 'FLIGHT DECK / A compact forward canopy keeps the pilot close to the craft centreline.',
  };

  const selectCraft = (id: string): void => {
    const record = CRAFT.find((item) => item.id === id);
    if (!record) return;
    selected = id;
    craftGroups.forEach((craft, craftId) => { craft.visible = craftId === id; });
    choiceButtons.forEach((button) => {
      const isSelected = button.dataset.ship === id;
      button.classList.toggle('is-active', isSelected);
      button.setAttribute('aria-pressed', String(isSelected));
    });
    if (title) title.textContent = record.name;
    if (flightClass) flightClass.textContent = record.flightClass;
    if (description) description.textContent = record.description;
    if (specs) specs.innerHTML = `<span>CREW <b>${record.crew}</b></span><span>DRIVE <b>${record.drive}</b></span><span>ROLE <b>${record.role}</b></span>`;
    if (annotation) annotation.textContent = 'SELECT A HOTSPOT TO INSPECT THE CRAFT.';
  };
  choiceButtons.forEach((button) => button.addEventListener('click', () => selectCraft(button.dataset.ship ?? 'wraith')));
  document.querySelectorAll<HTMLButtonElement>('.ship-hotspot').forEach((button) => {
    button.addEventListener('click', () => {
      if (annotation) annotation.textContent = hotspotCopy[button.dataset.hotspot ?? ''] ?? 'FLIGHT SYSTEM / NO FURTHER DATA.';
    });
  });
  selectCraft(selected);

  const observer = new IntersectionObserver(([entry]) => {
    active = entry.isIntersecting;
    if (controls) controls.enabled = active;
    if (viewport) viewport.classList.toggle('is-active', active);
  }, { threshold: 0.24 });
  if (section) observer.observe(section);

  return {
    get isActive() { return active; },
    update(delta) {
      if (active && !previousActive) {
        camera.position.set(0, 0.8, 21);
        camera.lookAt(0, 0, 0);
        if (controls) {
          controls.target.set(0, 0, 0);
          controls.update();
        }
      }
      if (controls) controls.update(delta);
      previousActive = active;
      const craft = craftGroups.get(selected);
      if (craft && !active) craft.rotation.y += delta * 0.08;
    },
    resize() { controls?.update(); },
    dispose() {
      observer.disconnect();
      controls?.dispose();
      scene.remove(group);
      craftGroups.forEach((craft) => {
        craft.traverse((object) => {
          if (object instanceof Mesh) {
            object.geometry.dispose();
            if (Array.isArray(object.material)) object.material.forEach((item) => item.dispose());
            else if (object.material !== engineMaterial) object.material.dispose();
          }
        });
      });
      engineMaterial.dispose();
      if (scene.environment === environmentTarget.texture) scene.environment = previousEnvironment;
      environmentTarget.dispose();
    },
  };
}
