import "@fontsource/libre-franklin/latin-400.css";
import "@fontsource/libre-franklin/latin-900.css";
import "./styles/main.css";
import { CHARACTERS, FACTIONS } from "./data/characters";
import { PLANETS } from "./data/planets";
import { SHIPS } from "./data/ships";
import { SYSTEMS } from "./data/systems";
import { TIMELINE } from "./data/timeline";
import { startSky } from "./engine/sky";

const motion = matchMedia("(prefers-reduced-motion: reduce)");
const text = (id: string, value: string) => {
  const el = document.getElementById(id);
  if (el) el.textContent = value;
};
const all = (selector: string) => [
  ...document.querySelectorAll<HTMLButtonElement>(selector),
];
const mark = (selector: string, key: string, id: string) =>
  all(selector).forEach((b) =>
    b.setAttribute("aria-pressed", String(b.dataset[key] === id)),
  );
const bind = (selector: string, key: string, fn: (id: string) => void) =>
  all(selector).forEach((b) =>
    b.addEventListener("click", () => fn(b.dataset[key] ?? "")),
  );
const sky = startSky(motion);
const intro = document.querySelector<HTMLDialogElement>("#intro-dialog")!;
let introTimer = 0;
const replay = document.querySelector<HTMLButtonElement>("#crawl-replay")!;
let introReturn: HTMLElement;
function playIntro(returnFocus: HTMLElement) {
  if (intro.open) return;
  intro.classList.toggle("static-intro", motion.matches);
  introReturn = returnFocus;
  intro.showModal();
  document.getElementById("intro-skip")?.focus({ preventScroll: true });
  if (!motion.matches)
    introTimer = window.setTimeout(() => intro.close(), 35200);
}
intro.addEventListener("close", () => {
  clearTimeout(introTimer);
  introReturn.focus({ preventScroll: true });
});
document
  .getElementById("intro-skip")
  ?.addEventListener("click", () => intro.close());
replay.addEventListener("click", () => playIntro(replay));
playIntro(document.getElementById("main-content")!);
motion.addEventListener("change", () => {
  if (intro.open && motion.matches) {
    clearTimeout(introTimer);
    intro.classList.add("static-intro");
  }
});
function planet(id: string) {
  const p = PLANETS.find((entry) => entry.id === id);
  if (!p) return;
  document.getElementById("worlds")!.dataset.world = id;
  mark("[data-planet]", "planet", id);
  text("planet-class", p.classification);
  text("planet-name", p.name);
  text("planet-description", p.description);
}
bind("[data-planet]", "planet", planet);
planet("tatooine");
function system(id: string) {
  const place = SYSTEMS.find((entry) => entry.id === id);
  if (!place) return;
  mark("[data-map-system]", "mapSystem", id);
  text("system-class", place.region);
  text("system-name", place.name);
  text("system-description", place.detail);
}
bind("[data-map-system]", "mapSystem", system);
system("tatooine");

function faction(id: string) {
  const group = FACTIONS.find((entry) => entry.id === id);
  if (!group) return;
  mark("[data-faction]", "faction", id);
  text("faction-name", group.name);
  text("faction-description", group.description);
  document.getElementById("faction-panel")!.dataset.affiliation = id;
}
bind("[data-faction]", "faction", faction);
faction("rebel");
const tabs = all("[role=tab]");
function tab(index: number, focus = false) {
  tabs.forEach((b, i) => {
    const active = i === index;
    b.setAttribute("aria-selected", String(active));
    b.tabIndex = active ? 0 : -1;
    document.getElementById(b.getAttribute("aria-controls") ?? "")!.hidden =
      !active;
  });
  if (focus) tabs[index].focus();
}
tabs.forEach((b, i) => {
  b.addEventListener("click", () => tab(i));
  b.addEventListener("keydown", (e) => {
    const next = {
      ArrowLeft: (i + tabs.length - 1) % tabs.length,
      ArrowRight: (i + 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    tab(next, true);
  });
});
let filter = "all",
  characterId = "";
const search = document.querySelector<HTMLInputElement>("#character-search")!;
function characters() {
  const q = search.value.trim().toLowerCase();
  const records = CHARACTERS.filter(
    (x) =>
      (filter === "all" || x.faction === filter) &&
      [
        x.name,
        x.role,
        x.bio,
        FACTIONS.find((group) => group.id === x.faction)?.name,
      ]
        .join(" ")
        .toLowerCase()
        .includes(q),
  );
  const grid = document.getElementById("character-grid")!;
  grid.replaceChildren();
  if (!records.some((x) => x.id === characterId))
    characterId = records[0]?.id ?? "";
  function show(id: string) {
    characterId = id;
    const record = records.find((x) => x.id === id);
    text("character-name", record?.name ?? "No matches");
    text("character-role", record?.role ?? "");
    text("character-bio", record?.bio ?? "Try another name or affiliation.");
    mark("[data-character]", "character", id);
  }
  for (const record of records) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.character = record.id;
    b.textContent = record.name;
    b.addEventListener("click", () => show(record.id));
    grid.append(b);
  }
  grid.hidden = records.length === 0;
  show(characterId);
}
bind("[data-filter]", "filter", (id) => {
  filter = id;
  mark("[data-filter]", "filter", id);
  characters();
});
search.addEventListener("input", characters);
characters();
type Ship = (typeof SHIPS)[number];
type ShipTopic = keyof Ship["details"];
let currentShip: Ship = SHIPS[0];
function shipTopic(topic: string) {
  const details = currentShip.details;
  if (!Object.hasOwn(details, topic)) return;
  mark("[data-hotspot]", "hotspot", topic);
  text("ship-annotation", details[topic as ShipTopic]);
}
function ship(id: string) {
  const selection = SHIPS.find((entry) => entry.id === id);
  if (!selection) return;
  currentShip = selection;
  mark("[data-ship]", "ship", id);
  text("ship-name", selection.name);
  text("ship-class", selection.role);
  text("ship-description", selection.description);
  shipTopic("frame");
}
bind("[data-ship]", "ship", ship);
bind("[data-hotspot]", "hotspot", shipTopic);
ship(currentShip.id);

const chronology = [...TIMELINE].sort((a, b) => a.year - b.year);
let index = 0;
const select = document.querySelector<HTMLSelectElement>("#timeline-select")!;
chronology.forEach((r, i) =>
  select.add(new Option(r.year + " — " + r.title, String(i))),
);
function timeline(i: number) {
  index = Math.max(0, Math.min(chronology.length - 1, i));
  const r = chronology[index];
  text("timeline-year", String(r.year));
  text("timeline-title", r.title);
  text("timeline-category", r.episode ?? r.category);
  text("timeline-description", r.description);
  select.value = String(index);
  (document.getElementById("timeline-prev") as HTMLButtonElement).disabled =
    index === 0;
  (document.getElementById("timeline-next") as HTMLButtonElement).disabled =
    index === chronology.length - 1;
}
document
  .getElementById("timeline-prev")
  ?.addEventListener("click", () => timeline(index - 1));
document
  .getElementById("timeline-next")
  ?.addEventListener("click", () => timeline(index + 1));
select.addEventListener("change", () => timeline(Number(select.value)));
document.querySelector(".timeline")?.addEventListener("keydown", (e) => {
  const event = e as KeyboardEvent;
  if (event.target === select) return;
  if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
    event.preventDefault();
    timeline(index + (event.key === "ArrowRight" ? 1 : -1));
  }
});
timeline(0);
const wipe = document.getElementById("wipe")!;
let pendingWipe = 0;
const nav = [...document.querySelectorAll<HTMLAnchorElement>(".main-nav a")];

document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]').forEach((link) => {
  const target = document.getElementById(link.hash.slice(1));
  if (!target) return;
  link.addEventListener("click", (event) => {
    if (
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      link.classList.contains("skip-link")
    )
      return;
    if (motion.matches) return;
    event.preventDefault();
    clearTimeout(pendingWipe);
    wipe.classList.remove("moving");
    void wipe.offsetWidth;
    wipe.classList.add("moving");
    pendingWipe = window.setTimeout(() => {
      if (location.hash !== link.hash) history.pushState(null, "", link.hash);
      target.tabIndex = -1;
      target.focus({ preventScroll: true });
      target.scrollIntoView({ block: "start" });
      if (link.closest("#hero")) sky.jump();
    }, 235);
  });
});

const scenes = [...document.querySelectorAll<HTMLElement>(".scene-section")];
let navFrame = 0;
function updateNav() {
  navFrame = 0;
  const headerBottom = document
    .querySelector(".topbar")!
    .getBoundingClientRect().bottom;
  const marker = headerBottom + (window.innerHeight - headerBottom) * 0.3;
  const current = scenes.find((scene) => {
    const bounds = scene.getBoundingClientRect();
    return bounds.top <= marker && marker < bounds.bottom;
  });
  for (const link of nav) {
    if (link.hash === "#" + current?.id)
      link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  }
}
function queueNav() {
  if (!navFrame) navFrame = requestAnimationFrame(updateNav);
}
window.addEventListener("scroll", queueNav, { passive: true });
window.addEventListener("resize", queueNav, { passive: true });
wipe.addEventListener("animationend", () => wipe.classList.remove("moving"));
updateNav();
