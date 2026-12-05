import "@fontsource/libre-franklin/latin-900.css";
import "@fontsource/source-sans-3/latin-400.css";
import "@fontsource/source-sans-3/latin-600.css";
import "./archive/site.css";
import { defaultEra, eras } from "./archive/eras";
import { mountIntro } from "./archive/intros";
import { address, element, link, parseRoute } from "./archive/catalog";
import type { Route, Section } from "./archive/catalog";
import type { Selection } from "./archive/selection";
import { changeEra, dateForRoute } from "./archive/selection";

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
  "CRAIT · THE RESISTANCE",
  "AFTER EXEGOL",
];
const shot = document.querySelector<HTMLElement>("#shot")!;
const matte = shot.querySelector<HTMLElement>(".matte")!;
let frame: HTMLElement | undefined;
let grade: Animation | undefined;
function lightScene(id: string) {
  if (frame?.dataset.era === id) return;
  grade?.cancel();
  for (const node of matte.children) if (node !== frame) node.remove();
  const next = element("span", "frame-image");
  next.dataset.era = id;
  const asset = id === "rebellion" ? "yavin" : id;
  next.style.backgroundImage = `url("${import.meta.env.BASE_URL}art/${asset}.svg")`;
  matte.append(next);
  const old = frame;
  frame = next;
  if (!old) return;
  if (reduced.matches || shot.hidden) {
    old.remove();
    return;
  }
  grade = next.animate([{ opacity: 0 }, { opacity: 1 }], {
    duration: 180,
    easing: "ease-out",
  });
  void grade.finished.then(
    () => old.remove(),
    () => old.remove(),
  );
}
const docket = document.querySelector<HTMLElement>("#docket")!;
const scene = document.querySelector<HTMLElement>("#scene")!;
const slider = document.querySelector<HTMLInputElement>("#era")!;
const stops = document.querySelector<HTMLElement>("#era-stops")!;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const selection: Selection = { era: defaultEra };
let route: Route = parseRoute(location.hash);
let request = 0;
let shutter: Animation | undefined;
let travelled = false;
let cleanup: (() => void) | undefined;
const directoryViews = new Map<
  "people" | "factions",
  {
    era: (typeof eras)[number]["id"];
    body: HTMLDivElement;
    select: (id?: string, focus?: boolean) => void;
  }
>();

let selectRecord: ((id?: string) => void) | undefined;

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
  const era = eras[selection.era];
  const root = document.documentElement;
  root.dataset.era = era.id;
  if (!shot.hidden) lightScene(era.id);
  root.style.setProperty("--accent", era.accent);
  root.style.setProperty("--shade", era.shade);
  root.style.setProperty(
    "--progress",
    String(selection.era / (eras.length - 1)),
  );
  slider.value = String(selection.era);
  slider.setAttribute("aria-valuetext", era.name + ", " + era.dates);
  setText("era-name", era.name);
  setText("era-date", era.dates);
  setText("shot-era", era.name);
  setText("shot-date", era.id === "rebellion" ? "0 ABY" : era.dates);
  setText("main-title", era.title);
  setText("shot-line", era.line);
  setText("shot-caption", locations[selection.era]);
  buttons.forEach((button, i) =>
    button.setAttribute("aria-pressed", String(i === selection.era)),
  );
}

function selectEra(index: number) {
  index = Math.max(0, Math.min(eras.length - 1, index));
  if (index === selection.era) return;
  const direction = index > selection.era ? 1 : -1;
  changeEra(selection, index);
  if (route.section !== "home" && route.id) {
    history.replaceState(null, "", address(route.section));
    route = { section: route.section };
  }
  applyEra();
  render();
  if (!reduced.matches) {
    const title = shot.hidden
      ? docket.firstElementChild
      : shot.querySelector(".shot-copy");
    title?.animate(
      [
        { transform: `translateX(${direction * 16}px)` },
        { transform: "translateX(0)" },
      ],
      { duration: 180, easing: "ease-out" },
    );
  }
}

slider.addEventListener("input", () => selectEra(slider.valueAsNumber));
void import("./archive/era-gesture").then(({ bindEraGestures }) =>
  bindEraGestures(slider, () => selection.era, selectEra),
);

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
  lightScene(eras[selection.era].id);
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
  selectRecord = undefined;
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
  const sub = element("p", "eyebrow", eras[selection.era].name);
  header.append(sub, element("h1", "", labels[section]));
  const era = eras[selection.era].id;
  const cached =
    section === "people" || section === "factions"
      ? directoryViews.get(section)
      : undefined;
  const directory = cached?.era === era ? cached : undefined;
  const body = directory?.body ?? element("div", "scene-body");
  docket.replaceChildren(header, body);
  const mount = (id?: string) => {
    if (directory) {
      selectRecord = directory.select;
      directory.select(id, false);
      return;
    }
    if (section === "galaxy") {
      void import("./archive/map").then(({ mountMap }) => {
        if (serial === request) mountMap(body, era, id);
      });
      return;
    }
    if (section === "worlds") {
      void import("./archive/orbit").then(async ({ makeOrbit }) => {
        if (serial !== request) return;
        const orbit = await makeOrbit(body, era, id, reduced);
        if (!orbit) return;
        if (serial !== request) {
          orbit.dispose();
          return;
        }
        selectRecord = orbit.select;
        cleanup = orbit.dispose;
      });
      return;
    }
    if (section === "fleet") {
      void import("./archive/fleet").then(async ({ makeFleet }) => {
        if (serial !== request) return;
        const select = await makeFleet(body, era, id);
        if (serial === request) selectRecord = select;
      });
      return;
    }
    if (section === "chronicle") {
      void import("./archive/chronicle").then(async ({ makeChronicle }) => {
        if (serial !== request) return;
        const select = await makeChronicle(body, era, id, selection);
        if (serial === request) selectRecord = select;
      });
      return;
    }
    void import("./archive/records").then(
      async ({ getCollection, getNames, mountRecords }) => {
        const [records, names] = await Promise.all([
          getCollection(section),
          getNames(),
        ]);
        if (serial !== request) return;
        const select = mountRecords(body, section, records, era, names, id);
        directoryViews.set(section, { era, body, select });
        selectRecord = select;
      },
    );
  };
  const date = dateForRoute(selection, active);
  if (date && section !== "chronicle") {
    void import("./archive/date-record")
      .then(({ resolveDate }) => resolveDate(section, era, date))
      .then(({ id, note }) => {
        if (serial !== request) return;
        if (note) header.append(element("p", "date-fallback", note));
        mount(id);
      });
  } else mount(active.id);
}

function navigate(hash: string, jump = false, focus = true) {
  const next = parseRoute(hash);
  const sceneChange = route.section !== next.section;
  if (sceneChange && window.scrollY > 0) window.scrollTo(0, 0);
  route = next;
  if (!sceneChange && selectRecord && route.id) {
    docket.querySelector(".date-fallback")?.remove();
    selectRecord(route.id);
  } else render();
  if (sceneChange) {
    if (focus) scene.focus({ preventScroll: true });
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
  navigate(anchor.hash, anchor.hasAttribute("data-jump"), event.detail === 0);
});
document
  .querySelector<HTMLAnchorElement>(".skip")!
  .addEventListener("click", (event) => {
    event.preventDefault();
    scene.focus({ preventScroll: true });
    scene.scrollIntoView();
  });
window.addEventListener("hashchange", () => navigate(location.hash));
applyEra();
render();
mountIntro();

const searchButton = document.querySelector<HTMLButtonElement>("#search-open")!;
const loadSearch = () => import("./archive/search");
searchButton.addEventListener("pointerover", loadSearch, { once: true });
searchButton.addEventListener("focus", loadSearch, { once: true });
const openSearch = () => {
  searchButton.removeEventListener("click", openSearch);
  document.removeEventListener("keydown", searchShortcut);
  void loadSearch().then(({ mountSearch }) => {
    mountSearch();
    searchButton.click();
  });
};
const searchShortcut = (event: KeyboardEvent) => {
  if (
    event.key === "/" &&
    !(event.target as Element).closest(
      "input,textarea,select,[contenteditable]",
    )
  ) {
    event.preventDefault();
    openSearch();
  }
};
searchButton.addEventListener("click", openSearch);
document.addEventListener("keydown", searchShortcut);
