import { PLANETS } from "../data/planets";
import type { WorldsView } from "./view";
import "./worlds.css";

export function setupWorlds(motion: MediaQueryList) {
  const section = document.querySelector<HTMLElement>("#worlds")!;
  const stage = section.querySelector<HTMLElement>(".world-visual")!;
  const panel = section.querySelector<HTMLElement>("#world-detail")!;
  const tabs = [
    ...section.querySelectorAll<HTMLButtonElement>("[data-planet]"),
  ];
  const fields = {
    name: "planet-name",
    description: "planet-description",
    region: "world-region",
    system: "world-system",
    landscape: "world-landscape",
    inhabitants: "world-inhabitants",
    places: "world-places",
    event: "world-event",
    film: "world-film",
  } as const;

  let current = 0;
  let visible = false;
  let view: WorldsView | undefined;
  let loading = false;
  function show(index: number, direction = 0, focus = false) {
    const next = (index + PLANETS.length) % PLANETS.length;
    const world = PLANETS[next];
    const previous = current;
    current = next;
    section.dataset.world = world.id;
    for (const [field, id] of Object.entries(fields))
      document.getElementById(id)!.textContent =
        world[field as keyof typeof fields];
    for (const [position, tab] of tabs.entries()) {
      tab.setAttribute("aria-selected", String(position === next));
      tab.tabIndex = position === next ? 0 : -1;
    }
    panel.setAttribute("aria-labelledby", tabs[next].id);
    if (focus) tabs[next].focus({ preventScroll: true });
    if (next !== previous)
      view?.select(world.id, direction || Math.sign(next - previous));
  }

  for (const [index, tab] of tabs.entries())
    tab.addEventListener("click", () => show(index));
  section.addEventListener("keydown", (event) => {
    const direction = event.key === "ArrowRight" ? 1 : -1;
    const target = event.target as HTMLElement;
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      show(current + direction, direction, target.matches("[role=tab]"));
    } else if (
      target.matches("[role=tab]") &&
      ["Home", "End"].includes(event.key)
    ) {
      event.preventDefault();
      show(event.key === "Home" ? 0 : PLANETS.length - 1, 0, true);
    }
  });

  let touch: { x: number; y: number; id: number } | undefined;
  stage.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "mouse" || !event.isPrimary) return;
    touch = { x: event.clientX, y: event.clientY, id: event.pointerId };
    stage.setPointerCapture(event.pointerId);
  });
  stage.addEventListener("pointercancel", () => (touch = undefined));
  stage.addEventListener("pointerup", (event) => {
    if (!touch || event.pointerId !== touch.id) return;
    const x = event.clientX - touch.x;
    const y = event.clientY - touch.y;
    touch = undefined;
    if (Math.abs(x) < 45 || Math.abs(x) < Math.abs(y) * 1.4) return;
    const direction = x < 0 ? 1 : -1;
    show(current + direction, direction);
  });

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    view?.setVisible(visible);
    if (!visible || view || loading) return;
    loading = true;
    void import("./view")
      .then(({ WorldsView }) => {
        view = new WorldsView(stage, motion, PLANETS[current].id);
        view.setVisible(visible);
      })
      .catch(() => {
        loading = false;
      });
  }).observe(stage);
}
