import "@fontsource/libre-franklin/latin-400.css";
import "@fontsource/libre-franklin/latin-900.css";
import "./styles/main.css";
import { CHARACTERS } from "./data/characters";
import { PLANETS } from "./data/planets";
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
function playIntro() {
  if (intro.open) return;
  intro.classList.toggle("static-intro", motion.matches);
  intro.showModal();
  intro.classList.add("playing");
  document.getElementById("intro-skip")?.focus({ preventScroll: true });
  if (!motion.matches)
    introTimer = window.setTimeout(() => intro.close(), 35200);
}
intro.addEventListener("close", () => {
  clearTimeout(introTimer);
  intro.classList.remove("playing");
  document
    .querySelector<HTMLAnchorElement>(".wordmark")
    ?.focus({ preventScroll: true });
});
document
  .getElementById("intro-skip")
  ?.addEventListener("click", () => intro.close());
document.getElementById("crawl-replay")?.addEventListener("click", playIntro);
playIntro();
motion.addEventListener("change", () => {
  if (intro.open && motion.matches) {
    clearTimeout(introTimer);
    intro.classList.add("static-intro");
  }
});
function jump() {
  if (!motion.matches) sky.jump();
}
let planetId = "";
function planet(id: string) {
  const p = PLANETS.find((x) => x.id === id);
  if (!p) return;
  if (planetId && planetId !== id) jump();
  planetId = id;
  mark("[data-planet]", "planet", id);
  text("planet-class", p.classification);
  text("planet-name", p.name);
  text("planet-description", p.description);
}
bind("[data-planet]", "planet", planet);
planet("tatooine");
function system(id: string) {
  const s = SYSTEMS.find((x) => x.id === id);
  if (!s) return;
  mark("[data-system]", "system", id);
  mark("[data-map-system]", "mapSystem", id);
  text("system-class", s.classification);
  text("system-name", s.name);
  text("system-description", s.detail);
  const b = document.querySelector<HTMLElement>(
    '[data-map-system="' + id + '"]',
  );
  if (b)
    document
      .getElementById("selected-route")
      ?.setAttribute(
        "d",
        "M416 218.4L" +
          parseFloat(b.style.getPropertyValue("--x")) * 8 +
          " " +
          parseFloat(b.style.getPropertyValue("--y")) * 5.2,
      );
}
bind("[data-system]", "system", system);
bind("[data-map-system]", "mapSystem", system);
system("corellia");
const factions: Record<string, [string, string, string]> = {
  jedi: [
    "Jedi Order",
    "Guardians of peace",
    "Obi-Wan Kenobi and Yoda survived Order 66 and later trained Luke Skywalker.",
  ],
  sith: [
    "Sith Order",
    "The dark side",
    "Darth Sidious and Darth Vader ruled the Empire until the Battle of Endor.",
  ],
  rebel: [
    "Rebel Alliance",
    "Resistance",
    "Leia Organa and the Rebel fleet destroyed the Death Star at Yavin.",
  ],
  empire: [
    "Galactic Empire",
    "Imperial rule",
    "Emperor Palpatine dissolved the Senate as the first Death Star became operational.",
  ],
  clans: [
    "Mandalorians",
    "Clans and creed",
    "Din Djarin protected Grogu after the fall of the Empire.",
  ],
};
function faction(id: string) {
  const record = factions[id];
  if (!record) return;
  mark("[data-faction]", "faction", id);
  text("faction-name", record[0]);
  text("faction-class", record[1]);
  text("faction-description", record[2]);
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
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      tab(1 - i, true);
    }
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
      [x.name, x.role, x.bio].join(" ").toLowerCase().includes(q),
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
  show(characterId);
}
bind("[data-filter]", "filter", (id) => {
  filter = id;
  mark("[data-filter]", "filter", id);
  characters();
});
search.addEventListener("input", characters);
characters();
const ships: Record<string, [string, string, string, string, string, string]> =
  {
    wraith: [
      "X-Wing",
      "Rebel starfighter",
      "Luke Skywalker flew an X-wing at the Battle of Yavin.",
      "Four sublight engines power the fighter.",
      "Its S-foils open into an X-shaped combat configuration.",
      "One pilot flies with an astromech droid.",
    ],
    courier: [
      "Millennium Falcon",
      "Modified light freighter",
      "Han Solo and Chewbacca flew the Falcon during the rescue of Princess Leia.",
      "Its modified hyperdrive is central to the Kessel Run.",
      "The freighter has an offset cockpit and forward mandibles.",
      "Han Solo and Chewbacca usually fly together.",
    ],
    interceptor: [
      "TIE Fighter",
      "Imperial fighter",
      "TIE fighters pursued the Falcon after its escape from the Death Star.",
      "Twin ion engines give the fighter its name.",
      "A central cockpit sits between two solar panels.",
      "The standard fighter carries one pilot.",
    ],
    bastion: [
      "Star Destroyer",
      "Imperial capital ship",
      "The Devastator captured Princess Leia’s Tantive IV above Tatooine.",
      "Large sublight engines propel the ship.",
      "The wedge-shaped hull carries fighters and weapons.",
      "A command bridge overlooks the hull.",
    ],
  };
let shipId = "wraith";
function ship(id: string) {
  const s = ships[id];
  if (!s) return;
  shipId = id;
  mark("[data-ship]", "ship", id);
  text("ship-name", s[0]);
  text("ship-class", s[1]);
  text("ship-description", s[2]);
  text("ship-annotation", "");
  mark("[data-hotspot]", "hotspot", "");
}
bind("[data-ship]", "ship", ship);
ship(shipId);
bind("[data-hotspot]", "hotspot", (id) => {
  const i = ["drive", "frame", "cockpit"].indexOf(id);
  if (i >= 0) {
    mark("[data-hotspot]", "hotspot", id);
    text("ship-annotation", ships[shipId][i + 3]);
  }
});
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
document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]').forEach((a) =>
  a.addEventListener("click", (e) => {
    const target = document.querySelector(a.hash);
    if (!target || motion.matches || a.classList.contains("skip-link")) return;
    e.preventDefault();
    wipe.classList.remove("moving");
    void wipe.offsetWidth;
    wipe.classList.add("moving");
    window.setTimeout(() => {
      target.scrollIntoView({ block: "start", behavior: "instant" });
      history.replaceState(null, "", a.hash);
      if (a.closest("#hero")) jump();
    }, 235);
  }),
);
const observer = new IntersectionObserver(
  (entries) => {
    for (const entry of entries)
      if (entry.isIntersecting)
        document
          .querySelectorAll<HTMLAnchorElement>(".main-nav a")
          .forEach((a) => {
            if (a.hash === "#" + entry.target.id)
              a.setAttribute("aria-current", "location");
            else a.removeAttribute("aria-current");
          });
  },
  { threshold: 0.45 },
);
document.querySelectorAll(".scene-section").forEach((s) => observer.observe(s));
