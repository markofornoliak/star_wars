import {
  BoxGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  AmbientLight,
  DirectionalLight,
  GridHelper,
  Scene,
  Shape,
  SphereGeometry,
  Vector3,
  PerspectiveCamera,
  WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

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
  const hull = new MeshStandardMaterial({ color: record.colour, metalness: 0.42, roughness: 0.38 });
  const trim = new MeshStandardMaterial({ color: 0x233349, metalness: 0.35, roughness: 0.42 });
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

// The model must be rendered inside its own visual viewport, not behind a text panel.
export function createHangarScene(): HangarController {
  const viewport = document.querySelector<HTMLElement>('#ship-viewport');
  if (!viewport) return { isActive: false, update() {}, resize() {}, dispose() {} };
  const host = viewport;
  const canvas = document.createElement('canvas');
  canvas.className = 'local-hangar-canvas';
  canvas.setAttribute('aria-hidden','true');
  host.append(canvas);
  const scene = new Scene();
  scene.background = new Color(0x0b1725);
  const camera = new PerspectiveCamera(38,1,.1,100);
  camera.position.set(8,5.5,12);
  camera.lookAt(0,0,0);
  scene.add(new AmbientLight(0xb9c9dd,1.35));
  const key = new DirectionalLight(0xbfe9ff,2);
  key.position.set(5,8,7);
  const rim = new DirectionalLight(0x4fc3ff,1.2);
  rim.position.set(-5,2,-4);
  scene.add(key,rim);
  const grid = new GridHelper(18,18,0x346080,0x23354b);
  grid.position.y = -1.5;
  scene.add(grid);
  const group = new Group();
  scene.add(group);
  const engineMaterial = new MeshStandardMaterial({
    color: 0x8be4ff, emissive: new Color(0x2388bc), emissiveIntensity: .7, metalness: .2, roughness: .3,
  });
  const craftGroups = new Map<string,Group>();
  for (const [index,record] of CRAFT.entries()) {
    const craft = createCraft(record,engineMaterial);
    craft.visible = index === 0;
    group.add(craft);
    craftGroups.set(record.id,craft);
  }
  const controls = new OrbitControls(camera,host);
  controls.enableDamping = true;
  controls.dampingFactor = .075;
  controls.enablePan = false;
  controls.minDistance = 9;
  controls.maxDistance = 25;
  controls.target.set(0,0,0);
  controls.update();
  let renderer: WebGLRenderer | null = null;
  let failed = false;
  let active = false;
  const resize = (): void => {
    const width = Math.max(1,host.clientWidth);
    const height = Math.max(1,host.clientHeight);
    camera.aspect = width/height;
    camera.updateProjectionMatrix();
    renderer?.setSize(width,height,false);
  };
  const observer = new IntersectionObserver(([entry]) => { active = entry.isIntersecting; controls.enabled = active; },{threshold:.05});
  observer.observe(host);
  const handlers = new Map<HTMLButtonElement,()=>void>();
  document.querySelectorAll<HTMLButtonElement>('.ship-choice').forEach((button) => {
    const handler = (): void => { craftGroups.forEach((craft,id) => { craft.visible = id === button.dataset.ship; }); };
    handlers.set(button,handler);
    button.addEventListener('click',handler);
  });
  function initialise(): void {
    if (renderer || failed) return;
    try {
      renderer = new WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'low-power'});
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1,1));
      renderer.toneMappingExposure = .85;
      resize();
    } catch { failed = true; canvas.remove(); }
  }
  return {
    get isActive() { return active; },
    update() {
      if (!active) return;
      initialise();
      if (!renderer) return;
      controls.update();
      renderer.render(scene,camera);
      canvas.dataset.rendered = 'true';
    },
    resize,
    dispose() {
      observer.disconnect();
      controls.dispose();
      handlers.forEach((handler,button) => button.removeEventListener('click',handler));
      const materials = new Set<MeshStandardMaterial>();
      craftGroups.forEach((craft) => craft.traverse((object) => {
        if (object instanceof Mesh) {
          object.geometry.dispose();
          if (object.material instanceof MeshStandardMaterial) materials.add(object.material);
        }
      }));
      materials.forEach((material) => material.dispose());
      engineMaterial.dispose();
      grid.geometry.dispose();
      grid.material.dispose();
      renderer?.dispose();
      canvas.remove();
    },
  };
}
