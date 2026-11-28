export interface SystemRecord {
  id: string;
  name: string;
  classification: string;
  detail: string;
  position: [number, number, number];
}

export const SYSTEMS: SystemRecord[] = [
  { id: 'corellia', name: 'Corellia', classification: 'Industrial world', detail: 'shipyards and trade routes', position: [7.6, 0.2, 1.2] },
  { id: 'tatooine', name: 'Tatooine', classification: 'Desert planet', detail: 'two suns over the Outer Rim', position: [-8.1, -0.5, 2.1] },
  { id: 'hoth', name: 'Hoth', classification: 'Ice world', detail: 'remote glacial frontier', position: [1.1, 0.2, 8.7] },
  { id: 'naboo', name: 'Naboo', classification: 'Temperate world', detail: 'lakes, plains and ancient cities', position: [-3.6, -0.3, -6.2] },
  { id: 'endor', name: 'Endor', classification: 'Forest moon', detail: 'deep canopy beneath the gas giant', position: [10.1, 0.2, -4.1] },
  { id: 'coruscant', name: 'Coruscant', classification: 'Ecumenopolis', detail: 'the city-world at the galactic centre', position: [0.4, 0, 0.3] },
  { id: 'mustafar', name: 'Mustafar', classification: 'Volcanic world', detail: 'molten terrain and mineral fields', position: [-6.4, 0.1, 7.1] },
  { id: 'kessel', name: 'Kessel', classification: 'Mining world', detail: 'dangerous routes through the maelstrom', position: [5.1, -0.4, -9.3] },
];
