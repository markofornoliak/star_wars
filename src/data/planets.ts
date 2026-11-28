export interface PlanetRecord {
  id: string;
  name: string;
  classification: string;
  description: string;
  palette: [string, string, string];
  kind: number;
  facts: [string, string, string];
}

export const PLANETS: PlanetRecord[] = [
  {
    id: 'tatooine', name: 'Tatooine', classification: 'ARID / DESERT WORLD',
    description: 'A dry frontier beneath twin suns, where settlements cling to the edges of an immense desert.',
    palette: ['#4c2b21', '#d7a15f', '#f4d8a3'], kind: 1,
    facts: ['Two stars dominate the local sky', 'Settlements are scattered across the dune seas', 'Moisture farming supports isolated communities'],
  },
  {
    id: 'hoth', name: 'Hoth', classification: 'FROZEN / ICE WORLD',
    description: 'A remote world of glaciers and hard weather, where the horizon is almost entirely white.',
    palette: ['#2b4257', '#b9d1df', '#f4f8ff'], kind: 2,
    facts: ['A frozen surface covers much of the planet', 'Powerful storms sweep the open ice fields', 'Subsurface caves offer shelter from the cold'],
  },
  {
    id: 'endor', name: 'Endor', classification: 'TEMPERATE / FOREST MOON',
    description: 'A forest moon wrapped in enormous trees, dense undergrowth and deep green shadow.',
    palette: ['#122d24', '#477e4c', '#9abd76'], kind: 3,
    facts: ['The moon is covered in vast forests', 'The forest floor is rich with diverse life', 'Its orbit is dominated by a gas giant'],
  },
  {
    id: 'naboo', name: 'Naboo', classification: 'OCEANIC / TEMPERATE WORLD',
    description: 'A balanced landscape of blue water, rolling grasslands and elegant cities.',
    palette: ['#173d58', '#4b9eb1', '#a8d7ce'], kind: 4,
    facts: ['Broad oceans shape the planetary climate', 'The surface includes plains, lakes and wetlands', 'Its settlements blend architecture with landscape'],
  },
  {
    id: 'coruscant', name: 'Coruscant', classification: 'URBAN / ECUMENOPOLIS',
    description: 'A planet-spanning city whose illuminated surface continues long after daylight fades.',
    palette: ['#171b36', '#65617e', '#e3b97c'], kind: 5,
    facts: ['Urban development spans nearly the entire surface', 'Traffic and infrastructure form multiple city levels', 'It served as a political centre of the Republic'],
  },
  {
    id: 'mustafar', name: 'Mustafar', classification: 'VOLCANIC / LAVA WORLD',
    description: 'A harsh volcanic world where molten rivers cut through dark mineral terrain.',
    palette: ['#251316', '#9e3824', '#ffad48'], kind: 6,
    facts: ['The surface is shaped by intense volcanic activity', 'Lava flows cross fields of dark rock', 'The environment requires specialised protection'],
  },
];
