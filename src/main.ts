import "@fontsource/libre-franklin/latin-900.css";
import "@fontsource/source-sans-3/latin-400.css";
import "@fontsource/source-sans-3/latin-600.css";
import "./archive/site.css";
import { defaultEra, eras } from "./archive/eras";
import { mountIntro } from "./archive/intros";
import { address, element, link, parseRoute } from "./archive/catalog";
import type { Route, Section } from "./archive/catalog";

const labels: Record<Section, string> = {
  galaxy: "Galaxy",
  people: "People",
  factions: "Factions",
  worlds: "Worlds",
  fleet: "Fleet",
  chronicle: "Chronicle",
};
const locations = [
  "THE FIRST JEDI",
  "MALACHOR",
  "THE REPUBLIC FRONTIER",
  "NABOO · THE TRADE FEDERATION BLOCKADE",
  "FERRIX · MORLANA SECTOR",
  "YAVIN SYSTEM · THE GALACTIC CIVIL WAR",
  "MANDALORE · THE OUTER RIM",
  "THE RESISTANCE",
  "AFTER EXEGOL",
];
const shot = document.querySelector<HTMLElement>("#shot")!;
const docket = document.querySelector<HTMLElement>("#docket")!;
const scene = document.querySelector<HTMLElement>("#scene")!;
const slider = document.querySelector<HTMLInputElement>("#era")!;
const stops = document.querySelector<HTMLElement>("#era-stops")!;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let eraIndex = defaultEra;
let route: Route = parseRoute(location.hash);
let request = 0;
let shutter: Animation | undefined;
let travelled = false;
let cleanup: (() => void) | undefined;

const names = [
  "Dawn",
  "Old Republic",
  "High Republic",
  "Fall",
  "Empire",
  "Rebellion",
  "New Republic",
  "First Order",
  "New Jedi Order",
];
const buttons = eras.map((era, i) => {
  const button = element("button", "era-stop", names[i]);
  button.type = "button";
  button.title = era.name;
  button.setAttribute("aria-label", era.name);
  button.onclick = () => selectEra(i);
  stops.append(button);
  return button;
});

function setText(id: string, value: string) {
  document.getElementById(id)!.textContent = value;
}

function applyEra() {
  const era = eras[eraIndex];
  const root = document.documentElement;
  root.dataset.era = era.id;
  root.style.setProperty("--accent", era.accent);
  root.style.setProperty("--shade", era.shade);
  root.style.setProperty("--progress", String(eraIndex / (eras.length - 1)));
  slider.value = String(eraIndex);
  slider.setAttribute("aria-valuetext", era.name + ", " + era.dates);
  setText("era-name", era.name);
  setText("era-date", era.dates);
  setText("shot-era", era.name);
  setText("shot-date", era.id === "rebellion" ? "0 ABY" : era.dates);
  setText("main-title", era.title);
  setText("shot-line", era.line);
  setText("shot-caption", locations[eraIndex]);
  buttons.forEach((button, i) =>
    button.setAttribute("aria-pressed", String(i === eraIndex)),
  );
}

function selectEra(index: number) {
  if (index === eraIndex) return;
  eraIndex = index;
  applyEra();
  render();
}

slider.addEventListener("input", () => selectEra(slider.valueAsNumber));

function reveal(jump: boolean) {
  if (reduced.matches) return;
  const layer = document.getElementById("shutter")!;
  shutter?.cancel();
  layer.dataset.jump = String(jump);
  shutter = layer.animate(
    [
      { transform: "translateX(0)", opacity: 1 },
      { transform: "translateX(103%)", opacity: 0.94 },
    ],
    { duration: jump ? 260 : 240, easing: "cubic-bezier(.39,.05,.33,1)" },
  );
}

function home() {
  const chronology = element("nav", "next-scenes");
  chronology.setAttribute("aria-label", "Saga scenes");
  for (const [section, subtitle] of [
    ["galaxy", "Systems and hyperspace routes"],
    ["people", "Lives across the eras"],
    ["chronicle", "Galactic and release order"],
  ] as const) {
    const item = link(labels[section], address(section), "next-scene");
    item.append(element("small", "", subtitle));
    chronology.append(item);
  }
  docket.replaceChildren(chronology);
}

function render() {
  const serial = ++request;
  cleanup?.();
  cleanup = undefined;
  const active = route;
  const section = active.section;
  shot.hidden = section !== "home";
  for (const node of document.querySelectorAll<HTMLAnchorElement>(
    ".sections a",
  )) {
    if (node.hash === address(section as Section))
      node.setAttribute("aria-current", "page");
    else node.removeAttribute("aria-current");
  }
  document.title =
    section === "home"
      ? "Star Wars / The Saga in Order"
      : labels[section] + " / The Saga in Order";
  if (section === "home") {
    home();
    return;
  }

  const header = element("header", "scene-title scene-title-" + section);
  const sub = element("p", "eyebrow", eras[eraIndex].name);
  header.append(sub, element("h1", "", labels[section]));
  const body = element("div", "scene-body");
  docket.replaceChildren(header, body);
  if (section === "galaxy") {
    void import("./archive/map").then(({ mountMap }) => {
      if (serial === request) mountMap(body, eras[eraIndex].id, active.id);
    });
    return;
  }
  void import("./archive/legacy").then(({ legacyRecords }) => {
    if (serial !== request) return;
    const records = legacyRecords(section);
    const selected =
      records.find((item) => item.id === active.id) ?? records[0];
    const sheet = element("article", "record-sheet");
    const list = element("nav", "record-list");
    list.setAttribute("aria-label", labels[section] + " records");
    for (const entry of records) {
      const row = link(entry.name, address(section, entry.id), "record-row");
      if (entry === selected) row.setAttribute("aria-current", "location");
      list.append(row);
    }
    sheet.append(
      element("p", "eyebrow", selected.role),
      element("h2", "", selected.name),
      element("p", "record-description", selected.description),
    );
    body.append(list, sheet);
    if (section !== "worlds") return;
    const stage = element("div", "planet-stage");
    stage.append(element("canvas"));
    stage.setAttribute(
      "aria-label",
      "Procedural orbit view of " + selected.name,
    );
    stage.setAttribute("role", "img");
    sheet.prepend(stage);
    void import("./worlds/view").then(({ WorldsView }) => {
      if (serial !== request) return;
      const view = new WorldsView(
        stage,
        reduced,
        selected.id as import("./data/planets").WorldId,
      );
      const visibility = new IntersectionObserver(([entry]) =>
        view.setVisible(entry.isIntersecting),
      );
      visibility.observe(stage);
      cleanup = () => {
        visibility.disconnect();
        view.dispose();
      };
    });
  });
}

function navigate(hash: string, jump = false) {
  const next = parseRoute(hash);
  const sceneChange = route.section !== next.section;
  route = next;
  render();
  if (sceneChange) {
    window.scrollTo(0, 0);
    scene.focus({ preventScroll: true });
    reveal(jump && !travelled);
    if (jump) travelled = true;
  }
}

document.addEventListener("click", (event) => {
  const anchor = (event.target as Element).closest<HTMLAnchorElement>(
    'a[href^="#/"]',
  );
  if (
    !anchor ||
    event.button ||
    event.metaKey ||
    event.ctrlKey ||
    event.altKey ||
    event.shiftKey
  )
    return;
  event.preventDefault();
  if (anchor.hash === location.hash) return;
  history.pushState(null, "", anchor.hash);
  navigate(anchor.hash, anchor.hasAttribute("data-jump"));
});
window.addEventListener("hashchange", () => navigate(location.hash));
applyEra();
render();
mountIntro();
