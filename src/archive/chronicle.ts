import { address, element, link } from "./catalog";
import { eras, galacticYear } from "./eras";
import type { EraId } from "./eras";
import { rememberDate } from "./selection";
import type { Selection } from "./selection";
import { describeDossier, getNames } from "./records";
import type { Entry } from "./records";
import data from "./data/chronicle.json";
import "./chronicle.css";

interface Moment extends Entry {
  year: number | null;
  release: string;
  displayYear?: string;
}

const moments = data as unknown as readonly Moment[];
const longDate = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeZone: "UTC",
});
const printYear = (year: number | null) =>
  year === null ? "Undated" : galacticYear(year);
const printRelease = (date: string) =>
  longDate.format(new Date(date + "T00:00:00Z"));
type Axis = "galactic" | "release";
let previousAxis: Axis = "galactic";
let showAll = false;
let previousEra: EraId | undefined;

export async function makeChronicle(
  body: HTMLElement,
  era: EraId,
  initial: string | undefined,
  selection: Selection,
) {
  const names = await getNames();
  if (!body.isConnected) return;
  if (previousEra !== era) showAll = false;
  previousEra = era;
  body.classList.add("chronicle-deck");
  const controls = element("section", "chronicle-controls");
  const axes = element("div", "chronicle-modes");
  axes.setAttribute("role", "group");
  axes.setAttribute("aria-label", "Chronicle axis");
  const scope = element("button", "mode-button", "All eras");
  scope.type = "button";
  const list = element("ol", "chronicle-list");
  list.setAttribute("aria-label", "Chronology");
  const view = element("div", "chronicle-dossier");
  const buttons = (
    [
      ["galactic", "Galactic dates"],
      ["release", "Release dates"],
    ] as const
  ).map(([axis, label]) => {
    const button = element("button", "mode-button", label);
    button.type = "button";
    button.onclick = () => {
      previousAxis = axis;
      updateTrack();
    };
    axes.append(button);
    return { button, axis };
  });
  const eraMoments = moments.filter((entry) => entry.eras.includes(era));
  controls.append(axes, scope);
  body.append(controls, list, view);
  scope.onclick = () => {
    showAll = !showAll;
    updateTrack();
  };

  function updateTrack() {
    const selected = moments.find((moment) => moment.id === selection.date?.id);
    const activeAxis = previousAxis;
    for (const { button, axis } of buttons)
      button.setAttribute("aria-pressed", String(axis === activeAxis));
    scope.setAttribute("aria-pressed", String(showAll));
    const visible = [...(showAll ? moments : eraMoments)];
    if (selected && !visible.includes(selected)) visible.push(selected);
    visible.sort((a, b) =>
      activeAxis === "galactic"
        ? (a.year ?? Infinity) - (b.year ?? Infinity)
        : a.release.localeCompare(b.release),
    );
    const rows: HTMLLIElement[] = [];
    for (const moment of visible) {
      const row = element("li", "chronicle-tick");
      row.dataset.year = String(moment.year);
      row.dataset.release = moment.release;
      row.classList.toggle("yavin-anchor", moment.id === "battle-yavin");
      const date =
        activeAxis === "galactic"
          ? (moment.displayYear ?? printYear(moment.year))
          : printRelease(moment.release);
      const button = link(
        "",
        address("chronicle", moment.id),
        "chronicle-record",
      );
      if (moment === selected) button.setAttribute("aria-current", "location");
      button.append(
        element("span", "chronicle-date", date),
        element("span", "chronicle-name", moment.name),
        element("span", "chronicle-kind", moment.role),
      );
      row.append(button);
      rows.push(row);
    }
    if (!rows.length)
      rows.push(
        element(
          "li",
          "chronicle-empty",
          "No released screen stories assigned to this era.",
        ),
      );
    list.replaceChildren(...rows);
    if (selected) {
      const alternate =
        activeAxis === "galactic"
          ? printRelease(selected.release)
          : (selected.displayYear ?? printYear(selected.year));
      const stamp = element(
        "p",
        "chronicle-alternate",
        `${activeAxis === "galactic" ? "Release reference" : "Galactic date"}  ·  ${alternate}`,
      );
      view.replaceChildren(
        stamp,
        describeDossier(selected, "chronicle", era, names),
      );
    } else {
      view.replaceChildren(
        element("h2", "", eras.find((item) => item.id === era)!.name),
      );
    }
  }

  function select(id?: string) {
    const selected =
      moments.find((moment) => moment.id === id) ??
      moments.find((moment) => moment.id === selection.date?.id) ??
      eraMoments.find((moment) => moment.id === "battle-yavin") ??
      eraMoments[0];
    if (selected && (id || !selection.date)) rememberDate(selection, selected);
    updateTrack();
  }
  select(initial);
  return (next: string | undefined) => {
    select(next);
    if (matchMedia("(max-width: 920px)").matches) {
      view.scrollIntoView({ block: "start" });
      const title = view.querySelector<HTMLElement>("h2");
      if (title) {
        title.tabIndex = -1;
        title.focus({ preventScroll: true });
      }
    }
  };
}
