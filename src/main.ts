import '@fontsource/manrope/latin-400.css';
import '@fontsource/manrope/latin-500.css';
import '@fontsource/manrope/latin-600.css';
import '@fontsource/unbounded/latin-500.css';
import './styles/main.css';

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
  try {
    localStorage.setItem('navigator-accent', value);
  } catch {
    // Storage is optional; the in-memory setting remains active.
  }
}

if (colourControl) {
  let saved = 'blue';
  try {
    saved = localStorage.getItem('navigator-accent') ?? 'blue';
  } catch {
    // Use the default when storage is disabled.
  }
  colourControl.value = Object.hasOwn(accentColours, saved) ? saved : 'blue';
  setAccent(colourControl.value);
  colourControl.addEventListener('change', () => setAccent(colourControl.value));
}

window.addEventListener('scroll', updateScrollUI, { passive: true });
window.addEventListener('resize', updateScrollUI);
updateScrollUI();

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
});

const audioToggle = document.querySelector<HTMLButtonElement>('#audio-toggle');
audioToggle?.addEventListener('click', () => {
  const isOn = audioToggle.getAttribute('aria-pressed') === 'true';
  audioToggle.setAttribute('aria-pressed', String(!isOn));
  audioToggle.textContent = isOn ? 'AUDIO OFF' : 'AUDIO READY';
});

document.querySelectorAll<HTMLButtonElement>('.blade').forEach((blade) => {
  blade.addEventListener('click', () => {
    const colour = blade.dataset.blade ?? 'blue';
    if (colourControl) {
      colourControl.value = colour;
      setAccent(colour);
    }
    blade.classList.toggle('is-lit');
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
  document.body.classList.add('is-jumping');
  window.setTimeout(() => document.body.classList.remove('is-jumping'), 950);
  document.querySelector(target)?.scrollIntoView({ behavior: 'smooth' });
};

document.querySelector('.crawl-skip')?.addEventListener('click', () => jumpTo('#galaxy'));
document.querySelector('#crawl-replay')?.addEventListener('click', () => jumpTo('#transmission'));

void import('./engine/experience')
  .then(({ createExperience }) => createExperience())
  .catch((error: unknown) => {
    console.warn('3D navigation is unavailable; the accessible content remains active.', error);
    root.classList.add('is-lite');
  });
