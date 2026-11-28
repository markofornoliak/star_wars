export interface CharacterRecord {
  id: string;
  code: string;
  name: string;
  faction: 'jedi' | 'sith' | 'rebel' | 'empire' | 'mandalorian' | 'independent';
  factionLabel: string;
  role: string;
  tagline: string;
  bio: string;
}

export const CHARACTERS: CharacterRecord[] = [
  { id: 'wayfinder', code: '001', name: 'THE WAYFINDER', faction: 'jedi', factionLabel: 'JEDI', role: 'Seeker of forgotten paths', tagline: 'Reads the spaces between stars.', bio: 'A patient navigator who studies neglected routes and preserves the memory of places that no longer appear on modern charts. The Wayfinder believes that understanding is a form of courage.' },
  { id: 'veiled-one', code: '002', name: 'THE VEILED ONE', faction: 'sith', factionLabel: 'SITH', role: 'Architect of quiet influence', tagline: 'Every silence has a purpose.', bio: 'A strategist who rarely appears in public and prefers leverage to spectacle. Their plans are built from secrets, patience and a precise understanding of fear.' },
  { id: 'signal', code: '003', name: 'THE SIGNAL', faction: 'rebel', factionLabel: 'REBEL', role: 'Voice carried across the void', tagline: 'A message can move a fleet.', bio: 'A communications specialist who keeps distant outposts connected when official channels fall silent. Their transmissions carry warnings, hope and carefully chosen truths.' },
  { id: 'strategist', code: '004', name: 'THE STRATEGIST', faction: 'empire', factionLabel: 'IMPERIAL', role: 'Order drawn in precise lines', tagline: 'Sees a system, not a battlefield.', bio: 'A senior planner who turns incomplete intelligence into rigid operational maps. The Strategist trusts logistics, discipline and the power of a well-timed decision.' },
  { id: 'wanderer', code: '005', name: 'THE WANDERER', faction: 'mandalorian', factionLabel: 'CLAN', role: 'Allegiance forged through action', tagline: 'A promise is stronger than steel.', bio: 'A travelling craftsperson and protector who carries the traditions of a dispersed clan. Their loyalty is earned through deeds rather than titles.' },
  { id: 'cartographer', code: '006', name: 'THE CARTOGRAPHER', faction: 'independent', factionLabel: 'INDEPENDENT', role: 'Knows where maps end', tagline: 'The unknown is still a destination.', bio: 'An independent surveyor who maps gravitational anomalies and routes outside established networks. They trade in knowledge, not allegiance.' },
  { id: 'archivist', code: '007', name: 'THE ARCHIVIST', faction: 'jedi', factionLabel: 'JEDI', role: 'Keeper of the quiet archive', tagline: 'What is remembered can return.', bio: 'A scholar who catalogues lost languages, damaged records and histories erased by conflict. The Archivist travels lightly and listens before acting.' },
  { id: 'ashen-vow', code: '008', name: 'THE ASHEN VOW', faction: 'sith', factionLabel: 'SITH', role: 'Bearer of the final oath', tagline: 'Resolve leaves a long shadow.', bio: 'A solitary duellist whose discipline is built around a single unbroken promise. The Ashen Vow sees every encounter as a test of purpose.' },
];
