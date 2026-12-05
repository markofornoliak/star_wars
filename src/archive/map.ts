import data from "./data/worlds.json";
import { address, element, link, navigateRecord } from "./catalog";
import type { RecordEntry } from "./catalog";
import type { EraId } from "./eras";

export interface WorldEntry extends RecordEntry {
  readonly planetClass: string;
  readonly appearances: readonly string[];
  readonly region: string;
  readonly sector: string | null;
  readonly grid: string | null;
  readonly note?: string;
}
export const worlds = data as unknown as readonly WorldEntry[];

const routes = [
  ["Perlemian Trade Route", "M516 352 Q617 258 705 185 T954 103", "PERLEMIAN"],
  [
    "Corellian Run",
    "M517 361 Q565 424 591 520 T835 793 T960 875",
    "CORELLIAN RUN",
  ],
  [
    "Corellian Trade Spine",
    "M521 483 Q521 603 549 661 T581 856 Q568 903 532 987",
    "CORELLIAN SPINE",
  ],
  [
    "Rimma Trade Route",
    "M513 397 Q572 558 534 698 T496 896 Q456 942 421 1018",
    "RIMMA",
  ],
  [
    "Hydian Way",
    "M443 104 Q472 153 485 214 T620 326 Q718 360 787 339 T882 247 Q949 162 979 125",
    "HYDIAN WAY",
  ],
] as const;

const regions = [
  ["Wild Space", 766, 40],
  ["Outer Rim", 872, 192],
  ["Hutt Space", 968, 551],
  ["Mid Rim", 329, 344],
  ["Expansion Region", 324, 395],
  ["Inner Rim", 341, 456],
  ["Colonies", 364, 505],
  ["Core Worlds", 430, 486],
  ["Deep Core", 467, 539],
  ["Unknown Regions", 148, 482],
] as const;

const svgNS = "http://www.w3.org/2000/svg";
function svg(name: string, attrs: Record<string, string | number>) {
  const node = document.createElementNS(svgNS, name);
  for (const [attr, value] of Object.entries(attrs))
    node.setAttribute(attr, String(value));
  return node;
}

const offsets: Readonly<Record<string, readonly [number, number]>> = {
  bespin: [-12, -15],
  hoth: [8, 12],
  geonosis: [15, 9],
  tatooine: [-9, 0],
  scarif: [-14, 0],
  narkina: [11, 15],
  endor: [-8, 8],
  "kef-bir": [12, -8],
  dqar: [4, 13],
  naboo: [-13, -8],
  cantonica: [12, -9],
  malachor: [1, 14],
};
const landmark = new Set([
  "yavin",
  "coruscant",
  "tatooine",
  "endor",
  "hoth",
  "naboo",
  "ferrix",
  "lothal",
  "exegol",
  "at-attin",
  "mandalore",
  "jakku",
  "brendok",
  "tython",
]);

function chartBackground() {
  const chart = svg("svg", {
    viewBox: "0 0 1100 1050",
    class: "chart",
    "aria-label": "Galactic chart, select a marked system",
  });
  const defs = svg("defs", {});
  const grid = svg("pattern", {
    id: "chart-grid",
    width: 50,
    height: 48,
    patternUnits: "userSpaceOnUse",
    x: 75,
    y: 25,
  });
  grid.append(
    svg("path", {
      d: "M50 0H0V48",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": 1,
      "stroke-opacity": 0.18,
    }),
  );
  defs.append(grid);
  chart.append(
    defs,
    svg("rect", {
      x: 75,
      y: 25,
      width: 950,
      height: 1008,
      fill: "url(#chart-grid)",
    }),
  );
  for (let i = 0; i < 19; i++) {
    const cell = svg("text", {
      x: 100 + i * 50,
      y: 18,
      class: "chart-cell",
      "text-anchor": "middle",
    });
    cell.textContent = String.fromCharCode(67 + i);
    chart.append(cell);
  }
  for (let i = 0; i < 21; i++) {
    const cell = svg("text", {
      x: 61,
      y: 55 + i * 48,
      class: "chart-cell",
      "text-anchor": "end",
    });
    cell.textContent = String(i + 1);
    chart.append(cell);
  }
  const arms = svg("g", { class: "chart-bands", "aria-hidden": "true" });
  [
    "M288 683C165 560 271 312 429 198S691 96 849 159s169 194 155 367-95 359-253 437-349 44-463-104Z",
    "M328 694c-67-104-61-243 10-343s196-141 299-77 217 50 217 224-131 336-268 354-204-43-258-158Z",
    "M371 657c-42-125 2-232 98-275 107-46 233 16 258 115 30 120-28 215-121 249s-197-12-235-89Z",
    "M404 616c-38-94 12-175 85-205 80-33 165 17 184 90 23 85-28 175-92 192-74 19-141-2-177-77Z",
    "M439 598c-17-47 10-124 61-143s111 14 122 67c11 51-18 105-62 121-49 18-100-4-121-45Z",
    "M464 573c-12-34 7-68 37-81s64 5 69 34c7 31-13 59-42 70s-53 4-64-23Z",
  ].forEach((d) => arms.append(svg("path", { d })));
  chart.append(arms);
  const names = svg("g", { class: "chart-regions", "aria-hidden": "true" });
  for (const [name, x, y] of regions) {
    const node = svg("text", { x, y });
    node.textContent = name;
    names.append(node);
  }
  chart.append(names);
  const lanes = svg("g", {
    class: "chart-routes",
    "aria-label": "Major canonical hyperspace lanes",
  });
  for (const [name, d] of routes) {
    const path = svg("path", { d });
    const label = svg("title", {});
    label.textContent = name;
    path.append(label);
    lanes.append(path);
  }
  chart.append(lanes);

  return chart;
}

let background: SVGElement | undefined;
function starChart(active: ReadonlySet<WorldEntry>, current?: WorldEntry) {
  background ??= chartBackground();
  const chart = background.cloneNode(true) as SVGElement;
  const arranged = Array.from(active).sort(
    (a, b) => Number(a === current) - Number(b === current),
  );
  for (const world of arranged) {
    if (!world.grid) continue;
    const [col, row] = world.grid.split("-");
    const [dx, dy] = offsets[world.id] ?? [0, 0];
    const x = 100 + (col.charCodeAt(0) - 67) * 50 + dx;
    const y = 49 + (Number(row) - 1) * 48 + dy;
    const point = svg("a", {
      href: address("galaxy", world.id),
      class: "chart-point",
      "aria-label": world.name,
    });
    if (world === current) point.setAttribute("aria-current", "location");
    const title = svg("title", {});
    title.textContent = `${world.name} · ${world.grid}`;
    point.append(
      title,
      svg("circle", { cx: x, cy: y, r: 19, class: "chart-hit" }),
      svg("circle", {
        cx: x,
        cy: y,
        r: world === current ? 9 : 4,
        class: "chart-dot",
      }),
    );
    if (world === current || landmark.has(world.id)) {
      const label = svg("text", { x: x + 13, y: y - 12, class: "chart-label" });
      label.textContent = world.name;
      point.append(label);
    }
    chart.append(point);
  }
  return chart;
}

const compactChart = matchMedia("(max-width: 830px)");
let updateCurrentSystemList: (() => void) | undefined;
compactChart.addEventListener("change", () => updateCurrentSystemList?.());

export function mountMap(body: HTMLElement, era: EraId, id?: string) {
  body.classList.add("map-body");
  const active = worlds.filter((world) => world.eras.includes(era));
  const selected =
    worlds.find((world) => world.id === id) ??
    active.find((world) => world.id === "yavin") ??
    active[0];
  const chart = element("div", "cartogram");
  chart.append(starChart(new Set(active), selected));
  const key = element("ul", "route-key");
  key.setAttribute("aria-label", "Hyperspace routes");
  for (const [name] of routes) key.append(element("li", "", name));
  const sidebar = element("div", "map-sidebar");
  const panel = element("article", "record-sheet");
  panel.append(
    element(
      "p",
      "eyebrow",
      selected
        ? [selected.region, selected.grid].filter(Boolean).join(" / ")
        : "Galactic chart",
    ),
    element("h2", "", selected?.name ?? "No systems catalogued"),
    element(
      "p",
      "record-description",
      selected?.description ??
        "This era has no mapped world dossier in the screen chronology.",
    ),
  );
  if (selected && !active.includes(selected)) {
    panel.append(
      element("p", "record-note", "This world has records in a different era."),
    );
  }
  if (selected)
    panel.append(
      link("Open the world dossier", address("worlds", selected.id), "entry"),
    );
  const label = element("label", "eyebrow", "Systems in this era");
  label.htmlFor = "map-system";
  const select = element("select", "system-select");
  select.id = "map-system";
  select.disabled = !selected;
  const choices =
    selected && !active.includes(selected) ? [selected, ...active] : active;
  for (const world of choices)
    select.add(new Option(world.name, world.id, false, world === selected));
  select.addEventListener("change", () => {
    navigateRecord("galaxy", select.value);
  });
  const systems = element("nav", "chart-system-list");
  systems.setAttribute("aria-label", "Mapped systems and grid references");
  function populateSystems() {
    if (!compactChart.matches || systems.childElementCount) return;
    for (const world of choices) {
      const row = link(world.name, address("galaxy", world.id), "chart-system");
      if (world === selected) row.setAttribute("aria-current", "location");
      if (world.grid) row.append(element("span", "", world.grid));
      systems.append(row);
    }
  }
  populateSystems();
  sidebar.append(panel, label, select, systems, key);
  body.append(chart, sidebar);
  return () => {
    updateCurrentSystemList = populateSystems;
    populateSystems();
  };
}
