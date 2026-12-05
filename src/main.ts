import "@fontsource/libre-franklin/latin-900.css";
import "@fontsource/source-sans-3/latin-400.css";
import "@fontsource/source-sans-3/latin-600.css";
import "./archive/site.css";
import "./archive/single-page.css";
import { defaultEra, eras } from "./archive/eras";
import { mountIntro } from "./archive/intros";
import { element } from "./archive/catalog";
import type { Selection } from "./archive/selection";
import { changeEra } from "./archive/selection";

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
let heroVisible = true;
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
const slider = document.querySelector<HTMLInputElement>("#era")!;
const stops = document.querySelector<HTMLElement>("#era-stops")!;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const selection: Selection = { era: defaultEra };
const singlePage = import("./archive/single-page");
let changePageEra: ((index: number) => void) | undefined;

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
  if (heroVisible) lightScene(era.id);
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
  applyEra();
  changePageEra?.(direction);
}

slider.addEventListener("input", () => selectEra(slider.valueAsNumber));
void import("./archive/era-gesture").then(({ bindEraGestures }) =>
  bindEraGestures(slider, () => selection.era, selectEra),
);
applyEra();
new IntersectionObserver(([entry]) => {
  heroVisible = entry.isIntersecting;
  if (heroVisible) lightScene(eras[selection.era].id);
}).observe(shot);
mountIntro();
void singlePage.then(({ mountSinglePage }) => {
  changePageEra = mountSinglePage(selection, reduced);
});

const searchButton = document.querySelector<HTMLButtonElement>("#search-open")!;
let searchReady: Promise<void> | undefined;
const prepareSearch = () => {
  searchReady ??= import("./archive/search").then(({ mountSearch }) => {
    searchButton.removeEventListener("click", openSearch);
    document.removeEventListener("keydown", searchShortcut);
    mountSearch();
  });
  return searchReady;
};
const openSearch = () => {
  void prepareSearch().then(() => searchButton.click());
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
const preloadSearch = () => {
  void prepareSearch();
};
searchButton.addEventListener("pointerover", preloadSearch, { once: true });
searchButton.addEventListener("focus", preloadSearch, { once: true });
if (typeof window.requestIdleCallback === "function")
  requestIdleCallback(preloadSearch, { timeout: 160 });
else window.setTimeout(preloadSearch, 70);
