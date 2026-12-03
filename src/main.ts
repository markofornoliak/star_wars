import '@fontsource-variable/archivo/standard.css';
import '@fontsource/ibm-plex-sans/latin-400.css';
import '@fontsource/ibm-plex-sans/latin-500.css';
import '@fontsource/ibm-plex-mono/latin-400.css';
import '@fontsource/ibm-plex-mono/latin-500.css';
import './styles/main.css';
import './styles/briefing.css';
import { CHARACTERS } from './data/characters';
import { TIMELINE } from './data/timeline';
import { PLANETS } from './data/planets';
import { SpaceAudio } from './audio/synth';

const root = document.documentElement;
const colourControl = document.querySelector<HTMLSelectElement>('#blade-colour');
const progress = document.querySelector<HTMLElement>('#scroll-progress');
const sectionNumber = document.querySelector<HTMLElement>('#section-number');
const sections = [...document.querySelectorAll<HTMLElement>('.scene-section')];

const accentColours: Record<string, string> = {
  blue: '#4FC3FF',
  green: '#8de8b2',
  red: '#FF3B3B',
  purple: '#c4a0ff',
  yellow: '#FFE81F',
};

function updateScrollUI(): void {
  const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
  const amount = maxScroll > 0 ? window.scrollY / maxScroll : 0;
  if (progress) progress.style.transform = `scaleY(${amount})`;
  const current = sections.reduce((found, section, index) => {
    return section.getBoundingClientRect().top <= window.innerHeight * 0.45 ? index + 1 : found;
  }, 1);
  if (sectionNumber) sectionNumber.textContent = String(current).padStart(2, '0');
}

function setAccent(value: string): void {
  const colour = accentColours[value] ?? accentColours.blue;
  root.style.setProperty('--accent', colour);
  root.dataset.accent = value;
  try { localStorage.setItem('navigator-accent', value); } catch { /* Optional storage. */ }
  document.dispatchEvent(new CustomEvent<string>('navigator-accent-change', { detail: colour }));
}

if (colourControl) {
  let saved = 'blue';
  try { saved = localStorage.getItem('navigator-accent') ?? 'blue'; } catch { /* Default remains active. */ }
  colourControl.value = Object.hasOwn(accentColours, saved) ? saved : 'blue';
  setAccent(colourControl.value);
  colourControl.addEventListener('change', () => setAccent(colourControl.value));
}

const qualityControl = document.querySelector<HTMLSelectElement>('#quality-select');
let savedQuality = 'auto';
try { savedQuality = localStorage.getItem('navigator-quality') ?? 'auto'; } catch { /* Optional storage. */ }
const validQuality = savedQuality === 'low' || savedQuality === 'high' ? savedQuality : 'auto';
if (qualityControl) {
  qualityControl.value = validQuality;
  root.dataset.quality = validQuality;
  qualityControl.addEventListener('change', () => {
    const value = qualityControl.value === 'low' || qualityControl.value === 'high' ? qualityControl.value : 'auto';
    root.dataset.quality = value;
    try { localStorage.setItem('navigator-quality', value); } catch { /* Optional storage. */ }
    document.dispatchEvent(new CustomEvent('navigator-quality-change', { detail: value }));
  });
}
const audio = new SpaceAudio();

const preloader = document.querySelector<HTMLElement>('#preloader');
const startButton = document.querySelector<HTMLButtonElement>('#jump-start');
const count = document.querySelector<HTMLElement>('#load-count');
const intro = document.querySelector<HTMLDialogElement>('#intro-dialog');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
let introTimer = 0;
let fromStart = false;
function playIntro(initial: boolean): void {
  if (!intro || intro.open) return;
  fromStart = initial;
  intro.classList.toggle('static-intro', motion.matches);
  intro.classList.remove('playing');
  intro.showModal();
  void intro.offsetWidth;
  intro.classList.add('playing');
  document.querySelector<HTMLElement>('#intro-skip')?.focus({preventScroll:true});
  if (!motion.matches) introTimer = window.setTimeout(()=>intro.close(),27000);
}
intro?.addEventListener('close',()=>{
  clearTimeout(introTimer);
  intro.classList.remove('playing');
  if (fromStart) document.querySelector<HTMLElement>('.hero-title')?.focus({preventScroll:true});
  else document.querySelector<HTMLElement>('#crawl-replay')?.focus({preventScroll:true});
});
document.querySelector('#intro-skip')?.addEventListener('click',()=>intro?.close());
const behind = [...document.querySelectorAll<HTMLElement>('.topbar,#main-content,.skip-link')];
behind.forEach(el=>{el.inert=true;});
startButton?.addEventListener('click',()=>{
  preloader?.remove();behind.forEach(el=>{el.inert=false;});playIntro(true);
});
if (count) count.textContent='READY / LOCAL ARCHIVE';
if (startButton) startButton.disabled=false;

const audioToggle = document.querySelector<HTMLButtonElement>('#audio-toggle');
audioToggle?.addEventListener('click', () => {
  const isOn = audioToggle.getAttribute('aria-pressed') === 'true';
  if (isOn) {
    audio.disable();
    audioToggle.setAttribute('aria-pressed', 'false');
    audioToggle.textContent = 'AUDIO OFF';
  } else {
    try {
      audio.enable();
      audioToggle.setAttribute('aria-pressed', 'true');
      audioToggle.textContent = 'AUDIO ON';
      audio.playJump();
    } catch {
      audioToggle.setAttribute('aria-pressed', 'false');
      audioToggle.textContent = 'AUDIO UNAVAILABLE';
    }
  }
});

document.querySelectorAll<HTMLButtonElement>('.blade').forEach((blade) => {
  blade.addEventListener('click', () => {
    const colour = blade.dataset.blade ?? 'blue';
    if (colourControl) { colourControl.value = colour; setAccent(colour); }
    blade.classList.toggle('is-lit');
    audio.setBlade(blade.classList.contains('is-lit'));
  });
});

for (const system of document.querySelectorAll<HTMLButtonElement>('.system-button')) {
  system.addEventListener('click', () => {
    document.querySelectorAll('.system-button').forEach((item) => item.classList.remove('is-selected'));
    system.classList.add('is-selected');
    const detail = document.querySelector<HTMLElement>('#system-detail');
    if (detail) detail.textContent = `BEACON LOCKED // ${system.textContent?.trim().replace(/\s+/g, ' ')} // COURSE PLOTTED.`;
  });
}

function selectPlanet(id: string): void {
  const planet = PLANETS.find((item) => item.id === id);
  if (!planet) return;
  document.querySelectorAll<HTMLElement>('.planet-card[data-planet]').forEach((card) => {
    const active = card.dataset.planet === id;
    card.classList.toggle('is-selected', active);
    card.setAttribute('aria-pressed', String(active));
  });
  const classification = document.querySelector<HTMLElement>('#planet-class');
  const name = document.querySelector<HTMLElement>('#planet-name');
  const description = document.querySelector<HTMLElement>('#planet-description');
  const facts = document.querySelector<HTMLElement>('#planet-facts');
  if (classification) classification.textContent = planet.classification;
  if (name) name.textContent = planet.name;
  if (description) description.textContent = planet.description;
  if (facts) {
    facts.replaceChildren();
    planet.facts.forEach((fact) => {
      const item = document.createElement('li');
      item.textContent = fact;
      facts.append(item);
    });
  }
  const fallback=document.getElementById('planet-fallback');
  fallback?.style.setProperty('--planet-tone',planet.kind===2?'#b9c3cf':'#78889a');
  document.dispatchEvent(new CustomEvent<string>('navigator-planet-change', { detail: id }));
}

document.querySelectorAll<HTMLElement>('.planet-card[data-planet]').forEach((card) => {
  card.addEventListener('click', () => { if (!motion.matches) document.dispatchEvent(new Event('navigator-hyperspace')); selectPlanet(card.dataset.planet ?? ''); });
});
selectPlanet('tatooine');

const shipProfiles = {
  wraith: { name: 'WRAITH INTERCEPTOR', flightClass: 'FLIGHT CLASS / 07-A', description: 'A compact long-range scout built for deep reconnaissance and rapid course changes.', crew: '01', drive: 'ION / IX', role: 'SCOUT' },
  courier: { name: 'MERIDIAN COURIER', flightClass: 'FLIGHT CLASS / 12-C', description: 'A fast diplomatic runner with a protected cabin and modular cargo spine.', crew: '02', drive: 'PULSE / IV', role: 'COURIER' },
  interceptor: { name: 'KITE INTERCEPTOR', flightClass: 'FLIGHT CLASS / 03-R', description: 'An agile pursuit craft with split stabilisers and a high-output twin drive.', crew: '01', drive: 'ION / XII', role: 'PURSUIT' },
  bastion: { name: 'BASTION HEAVY', flightClass: 'FLIGHT CLASS / 18-H', description: 'A reinforced escort vessel designed to protect convoys through unstable corridors.', crew: '04', drive: 'DUAL / V', role: 'ESCORT' },
} as const;
function selectShip(id: keyof typeof shipProfiles): void {
  const profile = shipProfiles[id];
  const title = document.querySelector<HTMLElement>('#ship-name');
  const flightClass = document.querySelector<HTMLElement>('#ship-class');
  const description = document.querySelector<HTMLElement>('#ship-description');
  const specs = document.querySelector<HTMLElement>('#ship-specs');
  if (title) title.textContent = profile.name;
  if (flightClass) flightClass.textContent = profile.flightClass;
  if (description) description.textContent = profile.description;
  if (specs) specs.innerHTML = '<span>CREW <b>' + profile.crew + '</b></span><span>DRIVE <b>' + profile.drive + '</b></span><span>ROLE <b>' + profile.role + '</b></span>';
  document.querySelectorAll<HTMLButtonElement>('.ship-choice').forEach((button) => {
    const active = button.dataset.ship === id;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  const annotation = document.querySelector<HTMLElement>('#ship-annotation');
  if (annotation) annotation.textContent = 'SELECT A HOTSPOT TO INSPECT THE CRAFT.';
}
document.querySelectorAll<HTMLButtonElement>('.ship-choice').forEach((button) => {
  button.addEventListener('click', () => {
    const id = button.dataset.ship as keyof typeof shipProfiles;
    if (Object.hasOwn(shipProfiles, id)) selectShip(id);
  });
});
const hotspotDescriptions: Record<string, string> = {
  drive: 'ION DRIVE / Twin exhaust assemblies direct thrust along the central flight axis.',
  frame: 'AEROSPACE FRAME / Lightweight plated alloy transfers stress into the swept wings.',
  cockpit: 'FLIGHT DECK / A compact forward canopy keeps the pilot close to the craft centreline.',
};
document.querySelectorAll<HTMLButtonElement>('.ship-hotspot').forEach((button) => {
  button.addEventListener('click', () => {
    const annotation = document.querySelector<HTMLElement>('#ship-annotation');
    if (annotation) annotation.textContent = hotspotDescriptions[button.dataset.hotspot ?? ''] ?? 'FLIGHT SYSTEM / NO FURTHER DATA.';
  });
});

const jumpTo = (target: string): void => {
  audio.playJump();
  document.body.classList.add('is-jumping');
  window.setTimeout(() => document.body.classList.remove('is-jumping'), 950);
  document.querySelector(target)?.scrollIntoView({ behavior: 'smooth' });
};
document.querySelector('.crawl-skip')?.addEventListener('click', () => jumpTo('#galaxy'));
document.querySelector('#crawl-replay')?.addEventListener('click', () => playIntro(false));

let activeCharacterFilter = 'all';
let lastCharacterTrigger: HTMLElement | null = null;
const characterGrid = document.querySelector<HTMLElement>('#character-grid');
const characterSearch = document.querySelector<HTMLInputElement>('#character-search');
const characterCount = document.querySelector<HTMLElement>('#character-count');
const characterDialog = document.querySelector<HTMLDialogElement>('#character-dialog');
const dialogAffiliation = document.querySelector<HTMLElement>('#dialog-affiliation');
const dialogName = document.querySelector<HTMLElement>('#dialog-name');
const dialogRole = document.querySelector<HTMLElement>('#dialog-role');
const dialogBio = document.querySelector<HTMLElement>('#dialog-bio');

function renderCharacters(): void {
  if (!characterGrid) return;
  const query = characterSearch?.value.trim().toLowerCase() ?? '';
  const matches = CHARACTERS.filter((character) => {
    const matchesFilter = activeCharacterFilter === 'all' || character.faction === activeCharacterFilter;
    const haystack = `${character.name} ${character.role} ${character.faction} ${character.bio}`.toLowerCase();
    return matchesFilter && haystack.includes(query);
  });
  characterGrid.replaceChildren();
  matches.forEach((character) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'character-card';
    card.setAttribute('aria-haspopup', 'dialog');
    card.innerHTML = `<span class="character-silhouette" aria-hidden="true"></span><span>${character.factionLabel} / ${character.code}</span><h3>${character.name}</h3><p>${character.tagline}</p>`;
    card.addEventListener('click', () => {
      if (!characterDialog || !dialogName || !dialogAffiliation || !dialogRole || !dialogBio) return;
      lastCharacterTrigger = card;
      dialogAffiliation.textContent = `PERSONNEL RECORD / ${character.factionLabel}`;
      dialogName.textContent = character.name;
      dialogRole.textContent = character.role;
      dialogBio.textContent = character.bio;
      characterDialog.showModal();
    });
    if (window.matchMedia('(pointer: fine)').matches && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      card.addEventListener('pointermove', (event: PointerEvent) => {
        const bounds = card.getBoundingClientRect();
        const x = (event.clientX - bounds.left) / bounds.width - 0.5;
        const y = (event.clientY - bounds.top) / bounds.height - 0.5;
        card.style.transform = `perspective(700px) rotateY(${x * 7}deg) rotateX(${-y * 7}deg) translateY(-3px)`;
      });
      card.addEventListener('pointerleave', () => { card.style.transform = ''; });
    }
    characterGrid.append(card);
  });
  if (characterCount) characterCount.textContent = `${String(matches.length).padStart(2, '0')} RECORDS / ${activeCharacterFilter.toUpperCase()} AFFILIATION`;
}
renderCharacters();

document.querySelectorAll<HTMLButtonElement>('.filter-chip').forEach((chip) => {
  chip.addEventListener('click', () => {
    activeCharacterFilter = chip.dataset.filter ?? 'all';
    document.querySelectorAll('.filter-chip').forEach((item) => {
      const active = item === chip;
      item.classList.toggle('is-active', active);
      item.setAttribute('aria-pressed', String(active));
    });
    renderCharacters();
  });
});
characterSearch?.addEventListener('input', renderCharacters);
characterDialog?.addEventListener('close', () => {
  lastCharacterTrigger?.focus();
  lastCharacterTrigger = null;
});

function renderTimeline(): void {
  const track = document.querySelector<HTMLElement>('#timeline-track');
  if (!track) return;
  track.replaceChildren();
  TIMELINE.forEach((record, index) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'timeline-card';
    card.setAttribute('aria-label', `${record.category}, ${record.year}: ${record.title}`);
    card.innerHTML = `<span class="timeline-category">${record.category}${record.episode ? ` / ${record.episode}` : ''}</span><span class="timeline-year">${record.year}</span><h3>${record.title}</h3><p>${record.description}</p>`;
    card.addEventListener('keydown', (event: KeyboardEvent) => {
      const next = event.key === 'ArrowRight' ? index + 1 : event.key === 'ArrowLeft' ? index - 1 : -1;
      if (next >= 0 && next < TIMELINE.length) {
        event.preventDefault();
        track.querySelectorAll<HTMLButtonElement>('.timeline-card')[next]?.focus();
      }
    });
    track.append(card);
  });
}
renderTimeline();
const timelineViewport = document.querySelector<HTMLElement>('#timeline-viewport');
document.querySelector('#timeline-prev')?.addEventListener('click', () => timelineViewport?.scrollBy({ left: -320, behavior: 'smooth' }));
document.querySelector('#timeline-next')?.addEventListener('click', () => timelineViewport?.scrollBy({ left: 320, behavior: 'smooth' }));

// The archive uses a native horizontal scroll region; no pinned layout or synthetic width.
void import('./engine/briefing')
  .then(({ createBriefing }) => createBriefing())
  .catch((error: unknown) => {
    void error;
    void import('./engine/fallback').then(({createCanvasFallback})=>createCanvasFallback());
  });

document.querySelector('#hero .line-link')?.addEventListener('click',()=>{if(!motion.matches)document.dispatchEvent(new Event('navigator-hyperspace'));});
const cursor = document.querySelector<HTMLElement>('#cursor-reticle');
if (cursor && window.matchMedia('(pointer: fine)').matches) {
  window.addEventListener('pointermove', (event: PointerEvent) => {
    cursor.style.transform = `translate3d(${event.clientX}px, ${event.clientY}px, 0)`;
  }, { passive: true });
  document.addEventListener('pointerover', (event: PointerEvent) => {
    if ((event.target as HTMLElement | null)?.closest('a,button,select,input')) cursor.classList.add('is-hovering');
    else cursor.classList.remove('is-hovering');
  });
}
window.addEventListener('pagehide', () => audio.disable(), { once: true });

window.addEventListener('scroll', updateScrollUI, { passive: true });
window.addEventListener('resize', updateScrollUI);
updateScrollUI();
