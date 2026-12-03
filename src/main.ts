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
import { SYSTEMS } from './data/systems';
import { renderBlueprint, highlightBlueprint } from './visuals/blueprints';
import { SpaceAudio } from './audio/synth';

const root = document.documentElement;
const progress = document.querySelector<HTMLElement>('#scroll-progress');
const sectionNumber = document.querySelector<HTMLElement>('#section-number');
const sections = [...document.querySelectorAll<HTMLElement>('.scene-section')];


function updateScrollUI(): void {
  const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
  const amount = maxScroll > 0 ? window.scrollY / maxScroll : 0;
  if (progress) progress.style.transform = `scaleY(${amount})`;
  const current = sections.reduce((found, section, index) => {
    return section.getBoundingClientRect().top <= window.innerHeight * 0.45 ? index + 1 : found;
  }, 1);
  if (sectionNumber) sectionNumber.textContent = String(current).padStart(2, '0');
  document.querySelectorAll<HTMLAnchorElement>('.main-nav a').forEach(a=>{if(a.hash==='#'+sections[current-1]?.id)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');});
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
  else document.querySelector<HTMLElement>('.settings summary')?.focus({preventScroll:true});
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
    blade.classList.toggle('is-lit');
    blade.setAttribute('aria-pressed',String(blade.classList.contains('is-lit')));
    const state=blade.querySelector('.blade-state');if(state)state.textContent=blade.classList.contains('is-lit')?'ACTIVE':'STANDBY';
    audio.setBlade(blade.classList.contains('is-lit'));
  });
});

const systemButtons=[...document.querySelectorAll<HTMLButtonElement>('[data-system],[data-map-system]')];
function selectSystem(id:string):void{
 const record=SYSTEMS.find(s=>s.id===id);if(!record)return;
 systemButtons.forEach(button=>{const active=(button.dataset.system??button.dataset.mapSystem)===id;button.classList.toggle('is-selected',active);button.setAttribute('aria-pressed',String(active));});
 const name=document.getElementById('system-name'),description=document.getElementById('system-description');
 if(name)name.textContent=record.name;
 const marker=document.querySelector<HTMLElement>('[data-map-system="'+id+'"]');const route=document.getElementById('selected-route');if(marker&&route){const x=parseFloat(marker.style.getPropertyValue('--mx'))*8,y=parseFloat(marker.style.getPropertyValue('--my'))*5.2;route.setAttribute('d','M416 218.4L'+x+' '+y);}
 const lock=document.getElementById('chart-lock');if(lock)lock.textContent='FIG. 01 / '+record.name.toUpperCase();
 if(description)description.textContent=record.classification+'. '+record.detail.charAt(0).toUpperCase()+record.detail.slice(1)+'.';
 const code=document.querySelector('#system-detail .terminal-label');if(code)code.textContent='BEACON RECORD / '+String(SYSTEMS.indexOf(record)+1).padStart(2,'0');
}
systemButtons.forEach(button=>button.addEventListener('click',()=>selectSystem(button.dataset.system??button.dataset.mapSystem??'')));
selectSystem('corellia');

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
  card.addEventListener('click', () => { if(card.classList.contains('is-selected'))return;if (!motion.matches) document.dispatchEvent(new Event('navigator-hyperspace')); selectPlanet(card.dataset.planet ?? ''); });
});
selectPlanet('tatooine');

const shipProfiles={
 wraith:{name:'X-WING',flightClass:'FLIGHT CLASS / STARFIGHTER',description:'A versatile starfighter associated with the Rebel Alliance. Its opening wing arrangement is interpreted here as an original schematic study.',crew:'PILOT + DROID',drive:'SUBLIGHT',role:'STARFIGHTER'},
 courier:{name:'MILLENNIUM FALCON',flightClass:'FLIGHT CLASS / FREIGHTER',description:'A modified light freighter known for its irregular planform and a long history of improbable escapes.',crew:'VARIABLE',drive:'HYPERDRIVE',role:'FREIGHTER'},
 interceptor:{name:'TIE FIGHTER',flightClass:'FLIGHT CLASS / INTERCEPTOR',description:'An Imperial fighter whose compact central cockpit sits between large solar-array wings.',crew:'PILOT',drive:'ION',role:'FIGHTER'},
 bastion:{name:'STAR DESTROYER',flightClass:'FLIGHT CLASS / CAPITAL SHIP',description:'A wedge-shaped capital vessel associated with Imperial power and fleet command.',crew:'COMPLEMENT',drive:'SUBLIGHT',role:'CAPITAL SHIP'},
} as const;
let activeShip:keyof typeof shipProfiles='wraith';
function selectShip(id:keyof typeof shipProfiles):void{
 activeShip=id;const profile=shipProfiles[id];
 for(const [selector,value] of [['#ship-name',profile.name],['#ship-class',profile.flightClass],['#ship-description',profile.description]]){const el=document.querySelector(selector);if(el)el.textContent=value;}
 const specs=document.getElementById('ship-specs');
 if(specs)specs.innerHTML='<span>CREW <b>'+profile.crew+'</b></span><span>DRIVE <b>'+profile.drive+'</b></span><span>ROLE <b>'+profile.role+'</b></span>';
 document.querySelectorAll<HTMLButtonElement>('.ship-choice').forEach(button=>{const active=button.dataset.ship===id;button.classList.toggle('is-active',active);button.setAttribute('aria-pressed',String(active));});
 const viewport=document.getElementById('ship-viewport');if(viewport)renderBlueprint(viewport,id);
 const annotation=document.getElementById('ship-annotation');if(annotation)annotation.textContent='SELECT A HOTSPOT TO INSPECT THE CRAFT.';
 document.querySelectorAll('.ship-hotspot').forEach(button=>button.setAttribute('aria-pressed','false'));
}
document.querySelectorAll<HTMLButtonElement>('.ship-choice').forEach(button=>button.addEventListener('click',()=>{const id=button.dataset.ship as keyof typeof shipProfiles;if(Object.hasOwn(shipProfiles,id))selectShip(id);}));
const hotspotDescriptions:Record<string,string>={drive:'DRIVE / Propulsion assembly in this schematic interpretation.',frame:'FRAME / Primary structural outline and supporting surfaces.',cockpit:'FLIGHT DECK / Crew compartment or command position.'};
document.querySelectorAll<HTMLButtonElement>('.ship-hotspot').forEach(button=>button.addEventListener('click',()=>{
 const id=button.dataset.hotspot??'';const annotation=document.getElementById('ship-annotation');if(annotation)annotation.textContent=hotspotDescriptions[id]??'NO FURTHER DATA.';
 document.querySelectorAll('.ship-hotspot').forEach(item=>item.setAttribute('aria-pressed',String(item===button)));highlightBlueprint(id);
}));
selectShip(activeShip);
const shipViewport=document.getElementById('ship-viewport');
shipViewport?.addEventListener('click',event=>{const target=(event.target as Element).closest<SVGElement>('[data-feature]');if(target?.dataset.feature)document.querySelector<HTMLButtonElement>('[data-hotspot="'+target.dataset.feature+'"]')?.click();});
if(matchMedia('(pointer:fine)').matches&&!motion.matches){shipViewport?.addEventListener('pointermove',event=>{const rect=shipViewport.getBoundingClientRect();shipViewport.style.setProperty('--shift-x',((event.clientX-rect.left)/rect.width-.5)*5+'px');shipViewport.style.setProperty('--shift-y',((event.clientY-rect.top)/rect.height-.5)*5+'px');});shipViewport?.addEventListener('pointerleave',()=>{shipViewport.style.setProperty('--shift-x','0px');shipViewport.style.setProperty('--shift-y','0px');});}
document.querySelector('#crawl-replay')?.addEventListener('click',()=>{document.querySelector<HTMLDetailsElement>('.settings')?.removeAttribute('open');playIntro(false);});
const intelTabs=[...document.querySelectorAll<HTMLButtonElement>('.intelligence-switch [role="tab"]')];
function selectIntel(index:number,focus=false):void{intelTabs.forEach((tab,i)=>{const active=i===index;tab.setAttribute('aria-selected',String(active));tab.tabIndex=active?0:-1;const panel=document.getElementById(tab.getAttribute('aria-controls')??'');if(panel)panel.hidden=!active;});if(focus)intelTabs[index]?.focus();}
intelTabs.forEach((tab,index)=>{tab.addEventListener('click',()=>selectIntel(index));tab.addEventListener('keydown',event=>{if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();selectIntel((index+1)%intelTabs.length,true);}});});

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

const silhouettes:Record<string,string>={
 wayfinder:'M8 96 14 69 29 60 26 48 25 25 34 13 50 13 59 25 58 48 55 60 70 69 76 96Z M28 28 56 28 53 45 31 45Z',
 'veiled-one':'M5 96 11 67 22 55 20 34 27 16 42 5 57 16 64 34 62 55 73 67 79 96Z M31 35 53 35 50 53 34 53Z',
 signal:'M9 96 16 70 31 61 29 52 24 46 24 28 31 19 53 19 60 28 60 46 55 52 53 61 68 70 75 96Z M18 30H66V39H18Z',
 strategist:'M9 96 17 66 32 59 29 49 29 27 24 19 33 12 51 12 60 19 55 27 55 49 52 59 67 66 75 96Z',
 wanderer:'M6 96 13 70 27 59 23 48 24 23 42 13 60 23 61 48 57 59 71 70 78 96Z M29 31H55V38H46V54H38V38H29Z',
 cartographer:'M8 96 14 67 29 59 26 47 25 25 34 14 50 14 59 25 58 47 55 59 70 67 76 96Z M29 29 55 29 58 42 26 42Z M35 58H49V75H35Z',
 archivist:'M6 96 13 67 25 58 21 41 25 22 42 10 59 22 63 41 59 58 71 67 78 96Z M30 37 54 37 52 50 42 57 32 50Z',
 'ashen-vow':'M7 96 14 67 29 58 25 42 28 24 32 12 37 23 42 9 47 23 52 12 56 24 59 42 55 58 70 67 77 96Z M29 37 55 37 51 49 33 49Z',
};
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
    card.innerHTML = `<span class="character-silhouette" aria-hidden="true"><svg viewBox="0 0 84 100"><path d="${silhouettes[character.id]??silhouettes.wayfinder}" fill="#263646" stroke="#88a9c2" stroke-width="1" fill-rule="evenodd"/><path d="M4 13V4H13M71 4H80V13M4 87V96H13M71 96H80V87" fill="none" stroke="#88a9c2" stroke-width="1"/></svg></span><span>${character.factionLabel} / ${character.code}</span><h3>${character.name}</h3><p>${character.tagline}</p>`;
    card.addEventListener('click', () => {
      if (!characterDialog || !dialogName || !dialogAffiliation || !dialogRole || !dialogBio) return;
      lastCharacterTrigger = card;
      dialogAffiliation.textContent = `PERSONNEL RECORD / ${character.factionLabel}`;
      dialogName.textContent = character.name;
      dialogRole.textContent = character.role;
      dialogBio.textContent = character.bio;
      characterDialog.showModal();
    });
    characterGrid.append(card);
  });
  if (!matches.length) {const empty=document.createElement('p');empty.className='empty-state';empty.textContent='No records found. Try another name or affiliation.';characterGrid.append(empty);}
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

const chronological=[...TIMELINE].sort((a,b)=>a.year-b.year);
const timelineViewport=document.getElementById('timeline-viewport');
let timelineActive=0;
function selectTimeline(index:number,scroll=false,focus=false):void{
 const cards=[...document.querySelectorAll<HTMLButtonElement>('.timeline-card')];timelineActive=Math.max(0,Math.min(index,cards.length-1));
 cards.forEach((card,i)=>{card.classList.toggle('is-active',i===timelineActive);card.setAttribute('aria-pressed',String(i===timelineActive));});
 const pos=document.getElementById('timeline-position');if(pos)pos.textContent=String(timelineActive+1).padStart(2,'0')+' / '+String(cards.length).padStart(2,'0');
 if(scroll)cards[timelineActive]?.scrollIntoView({block:'nearest',inline:'start',behavior:motion.matches?'instant':'smooth'});
 if(focus)cards[timelineActive]?.focus({preventScroll:true});
 const prev=document.querySelector<HTMLButtonElement>('#timeline-prev'),next=document.querySelector<HTMLButtonElement>('#timeline-next');if(prev)prev.disabled=timelineActive===0;if(next)next.disabled=timelineActive===cards.length-1;
}
const track=document.getElementById('timeline-track');
if(track)chronological.forEach((record,index)=>{
 const card=document.createElement('button');card.type='button';card.className='timeline-card';
 card.setAttribute('aria-label',record.year+': '+record.title);
 card.innerHTML='<span class="timeline-category">'+record.category+(record.episode?' / '+record.episode:'')+'</span><span class="timeline-year">'+record.year+'</span><h3>'+record.title+'</h3><p>'+record.description+'</p>';
 card.addEventListener('click',()=>selectTimeline(index,true));card.addEventListener('keydown',event=>{if(event.key==='ArrowRight'||event.key==='ArrowLeft'){event.preventDefault();selectTimeline(index+(event.key==='ArrowRight'?1:-1),true,true);}});track.append(card);
});
selectTimeline(0);
document.querySelector('#timeline-prev')?.addEventListener('click',()=>selectTimeline(timelineActive-1,true));
document.querySelector('#timeline-next')?.addEventListener('click',()=>selectTimeline(timelineActive+1,true));
timelineViewport?.addEventListener('scroll',()=>{const cards=[...timelineViewport.querySelectorAll('.timeline-card')];if(!cards.length)return;const left=timelineViewport.getBoundingClientRect().left;const nearest=cards.reduce((best,c,i)=>Math.abs(c.getBoundingClientRect().left-left)<Math.abs(cards[best].getBoundingClientRect().left-left)?i:best,0);selectTimeline(nearest);},{passive:true});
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
