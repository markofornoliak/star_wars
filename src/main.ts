import '@fontsource/manrope/latin-400.css';
import '@fontsource/manrope/latin-500.css';
import '@fontsource/manrope/latin-600.css';
import '@fontsource/unbounded/latin-500.css';
import './styles/main.css';
import { CHARACTERS } from './data/characters';
import { TIMELINE } from './data/timeline';
import { SpaceAudio } from './audio/synth';

const root = document.documentElement;
const colourControl = document.querySelector<HTMLSelectElement>('#blade-colour');
const progress = document.querySelector<HTMLElement>('#scroll-progress');
const sectionNumber = document.querySelector<HTMLElement>('#section-number');
const sections = [...document.querySelectorAll<HTMLElement>('.scene-section')];

const accentColours: Record<string, string> = {
  blue: '#74caff',
  green: '#8de8b2',
  red: '#ff5b67',
  purple: '#c4a0ff',
  yellow: '#f0d47a',
};

function updateScrollUI(): void {
  const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
  const amount = maxScroll > 0 ? window.scrollY / maxScroll : 0;
  if (progress) progress.style.transform = `scaleX(${amount})`;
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
let loadValue = 0;
const loadingTimer = window.setInterval(() => {
  loadValue = Math.min(100, loadValue + 8);
  if (count) count.textContent = String(loadValue).padStart(2, '0');
  if (loadValue === 100) window.clearInterval(loadingTimer);
}, 35);
startButton?.addEventListener('click', () => {
  preloader?.classList.add('is-dismissed');
  window.setTimeout(() => preloader?.remove(), 900);
  audio.playJump();
});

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

const jumpTo = (target: string): void => {
  audio.playJump();
  document.body.classList.add('is-jumping');
  window.setTimeout(() => document.body.classList.remove('is-jumping'), 950);
  document.querySelector(target)?.scrollIntoView({ behavior: 'smooth' });
};
document.querySelector('.crawl-skip')?.addEventListener('click', () => jumpTo('#galaxy'));
document.querySelector('#crawl-replay')?.addEventListener('click', () => jumpTo('#transmission'));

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
const timelineMedia = window.matchMedia('(min-width: 1000px) and (prefers-reduced-motion: no-preference)');
const moveTimeline = (direction: -1 | 1): void => {
  if (timelineMedia.matches) window.scrollBy({ top: direction * Math.round(window.innerWidth * 0.65), behavior: 'smooth' });
  else timelineViewport?.scrollBy({ left: direction * 320, behavior: 'smooth' });
};
document.querySelector('#timeline-prev')?.addEventListener('click', () => moveTimeline(-1));
document.querySelector('#timeline-next')?.addEventListener('click', () => moveTimeline(1));
let timelineAnimation: { kill: () => void } | null = null;
async function setupTimelinePin(): Promise<void> {
  const { gsap } = await import('gsap');
  const { ScrollTrigger } = await import('gsap/ScrollTrigger');
  gsap.registerPlugin(ScrollTrigger);
  const section = document.querySelector<HTMLElement>('#archive');
  const track = document.querySelector<HTMLElement>('#timeline-track');
  if (!section || !track || !timelineMedia.matches) return;
  const width = Math.max(0, track.scrollWidth - window.innerWidth + 180);
  if (width < 160) return;
  timelineAnimation = gsap.to(track, {
    x: -width,
    ease: 'none',
    scrollTrigger: {
      trigger: section,
      start: 'top top',
      end: () => `+=${Math.max(700, track.scrollWidth - window.innerWidth + 260)}`,
      scrub: 0.8,
      pin: true,
      anticipatePin: 1,
      invalidateOnRefresh: true,
    },
  });
}
void setupTimelinePin();
timelineMedia.addEventListener('change', () => {
  timelineAnimation?.kill();
  timelineAnimation = null;
  void setupTimelinePin();
});
window.addEventListener('load', () => {
  window.setTimeout(() => {
    void import('gsap/ScrollTrigger').then(({ ScrollTrigger }) => ScrollTrigger.refresh());
  }, 400);
}, { once: true });

void import('./engine/experience')
  .then(({ createExperience }) => createExperience())
  .catch((error: unknown) => {
    console.warn('3D navigation is unavailable; the accessible content remains active.', error);
    root.classList.add('is-lite');
  });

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
