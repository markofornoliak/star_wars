import { element, address, link, navigateRecord } from "./catalog";
import { describeDossier, getNames } from "./records";
import type { EraId } from "./eras";
import type { WorldEntry } from "./map";
import data from "./data/worlds.json";
import { WorldsView } from "../worlds/view";
import "./orbit.css";

const records = data as unknown as readonly WorldEntry[];

export async function makeOrbit(
  body: HTMLElement,
  era: EraId,
  initial: string | undefined,
  motion: MediaQueryList,
) {
  const index = await getNames();
  body.classList.add("orbit-deck");
  const collection = records.filter((record) => record.eras.includes(era));
  const controls = element("div", "orbit-controls");
  const label = element("label", "eyebrow", "Worlds in this era");
  label.htmlFor = "orbit-picker";
  const picker = element("select", "system-select");
  picker.id = "orbit-picker";
  const span = element("span", "orbit-order");
  const prev = link("Previous orbit", address("worlds"), "orbit-step");
  const next = link("Next orbit", address("worlds"), "orbit-step");
  controls.append(label, picker, span, prev, next);
  picker.addEventListener("change", () => {
    navigateRecord("worlds", picker.value);
  });
  const image = element("figure", "orbit-frame");
  const stage = element("div", "planet-stage");
  stage.append(element("canvas"));
  stage.setAttribute("role", "img");
  const caption = element("figcaption", "orbit-caption");
  image.append(stage, caption);
  const dossier = element("div", "orbit-dossier");
  body.append(controls, image, dossier);
  let view: WorldsView | undefined;
  let previous: WorldEntry | undefined;
  let inView = false;
  let nearby = false;
  let delayed: number | undefined;
  let current: WorldEntry | undefined;
  function clearDelay() {
    if (delayed === undefined) return;
    if (typeof window.cancelIdleCallback === "function")
      cancelIdleCallback(delayed);
    else clearTimeout(delayed);
    delayed = undefined;
  }

  function syncView() {
    if (!nearby || !current) {
      clearDelay();
      if (!view) return;
      view.dispose();
      view = undefined;
      stage.replaceChildren(element("canvas"));
      stage.dataset.renderer = "idle";
      delete stage.dataset.renderedWorld;
      return;
    }
    const create = () => {
      delayed = undefined;
      if (!view && nearby && current)
        view = new WorldsView(stage, motion, current.id, current.planetClass);
      view?.setVisible(inView);
    };
    if (view) view.setVisible(inView);
    else if (inView) {
      clearDelay();
      create();
    } else if (delayed === undefined) {
      delayed =
        typeof window.requestIdleCallback === "function"
          ? requestIdleCallback(create)
          : window.setTimeout(create, 40);
    }
  }
  const visibility = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    syncView();
  });
  const proximity = new IntersectionObserver(
    ([entry]) => {
      nearby = entry.isIntersecting;
      syncView();
    },
    { rootMargin: "600px 0px" },
  );

  let showing: readonly WorldEntry[] = collection;
  function select(id?: string) {
    const chosen = records.find((record) => record.id === id) ?? collection[0];
    current = chosen;
    stage.hidden = !chosen;
    controls.hidden = !chosen;
    if (!chosen) {
      syncView();
      dossier.replaceChildren(
        element("h2", "", "No worlds catalogued for this era"),
      );
      return;
    }
    const options = collection.includes(chosen)
      ? collection
      : [chosen, ...collection];
    if (
      !picker.options.length ||
      options.length !== showing.length ||
      options[0] !== showing[0]
    ) {
      picker.replaceChildren(
        ...options.map((item) => new Option(item.name, item.id)),
      );
      showing = options;
    }
    picker.value = chosen.id;
    const i = options.indexOf(chosen);
    const jump = (node: HTMLAnchorElement, target: WorldEntry | undefined) => {
      node.hidden = !target;
      if (target) node.href = address("worlds", target.id);
    };
    jump(prev, options[i - 1]);
    jump(next, options[i + 1]);
    span.textContent = `${i + 1} / ${options.length}`;
    stage.setAttribute("aria-label", "Procedural orbit view of " + chosen.name);
    caption.textContent = [chosen.name, chosen.grid, chosen.role + " terrain"]
      .filter(Boolean)
      .join(" / ");
    if (view && previous !== chosen) {
      view.select(
        chosen.id,
        i < options.indexOf(previous!) ? -1 : 1,
        chosen.planetClass,
      );
    }
    syncView();
    previous = chosen;
    const details = element("dl", "orbit-spec");
    for (const [key, value] of [
      ["Region", chosen.region],
      ["Sector", chosen.sector ?? "Unconfirmed"],
      ["Grid", chosen.grid ?? "Uncharted"],
      ["Surface", chosen.role],
    ])
      details.append(element("dt", "eyebrow", key), element("dd", "", value));
    const sheet = describeDossier(chosen, "worlds", era, index);
    const mapLink = link(
      "Locate on the galaxy map",
      address("galaxy", chosen.id),
      "entry",
    );
    dossier.replaceChildren(sheet, details, mapLink);
  }
  select(initial);
  return {
    select,
    attach: () => {
      visibility.observe(stage);
      proximity.observe(stage);
    },
    dispose: () => {
      visibility.disconnect();
      proximity.disconnect();
      inView = false;
      nearby = false;
      syncView();
    },
  };
}
