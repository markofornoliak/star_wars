import { address, element, link, navigateRecord } from "./catalog";
import { describeDossier, getNames } from "./records";
import type { Entry } from "./records";
import type { EraId } from "./eras";
import { shipDrawing } from "./ships-art";
import data from "./data/fleet.json";
import "./fleet.css";

interface Craft extends Entry {
  manufacturer: string;
  lengthM: number | null;
}

const entries = data as unknown as readonly Craft[];
const number = new Intl.NumberFormat("en", { maximumFractionDigits: 2 });
const dimension = (m: number) => number.format(m) + " m";

export async function makeFleet(
  body: HTMLElement,
  era: EraId,
  initial: string | undefined,
) {
  const names = await getNames();
  if (!body.isConnected) return;
  body.classList.add("fleet-deck");
  const inEra = entries.filter((item) => item.eras.includes(era));
  const controls = element("div", "fleet-controls");
  const label = element("label", "eyebrow", "Fleet in this era");
  label.htmlFor = "ship-picker";
  const picker = element("select", "system-select");
  picker.id = "ship-picker";
  const dossier = element("div", "fleet-dossier");
  const figure = element("figure", "fleet-plate");
  const chart = element("section", "fleet-chart");
  const chartHeader = element("div", "fleet-chart-head");
  const heading = element("h2", "", "Length comparison");
  const limits = element("div", "length-limits");
  limits.setAttribute("role", "group");
  limits.setAttribute("aria-label", "Length axis extent");
  chartHeader.append(heading, limits);
  const axis = element("div", "length-axis");
  const list = element("ul", "length-list");
  chart.append(chartHeader, axis, list);
  const compare = element("button", "mode-button", "Compare lengths");
  compare.type = "button";
  compare.onclick = () => {
    chart.scrollIntoView();
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  };
  controls.append(label, picker, compare);
  body.append(controls, figure, dossier, chart);
  picker.addEventListener("change", () => {
    navigateRecord("fleet", picker.value);
  });
  let active: Craft | undefined;
  let max = inEra.some((item) => item.lengthM && item.lengthM < 50) ? 50 : 4000;

  const ranges = [50, 4000, 200000].map((scale) => {
    const button = element(
      "button",
      "mode-button",
      scale > 1000 ? number.format(scale / 1000) + " km" : dimension(scale),
    );
    button.type = "button";
    button.onclick = () => {
      max = scale;
      updateChart();
    };
    limits.append(button);
    return { scale, button };
  });
  const craftByLength = inEra
    .filter((craft) => craft.lengthM !== null)
    .sort((a, b) => a.lengthM! - b.lengthM!);
  function updateChart() {
    for (const { scale, button } of ranges)
      button.setAttribute("aria-pressed", String(scale === max));
    const ticks = Array.from({ length: 5 }, (_, i) => dimension((max * i) / 4));
    axis.replaceChildren(...ticks.map((tick) => element("span", "", tick)));
    const visible = craftByLength.filter((craft) => craft.lengthM! <= max);
    list.replaceChildren(
      ...visible.map((craft) => {
        const row = element("li", "length-row");
        row.dataset.length = String(craft.lengthM);
        const anchor = link(craft.name, address("fleet", craft.id));
        if (craft === active) anchor.setAttribute("aria-current", "location");
        const bar = element("span", "length-mark");
        bar.style.setProperty("--length", `${(100 * craft.lengthM!) / max}%`);
        bar.setAttribute("aria-hidden", "true");
        row.append(
          anchor,
          bar,
          element("span", "length-value", dimension(craft.lengthM!)),
        );
        return row;
      }),
    );
    if (!visible.length)
      list.append(
        element(
          "li",
          "",
          "No confirmed lengths within this range for the selected era.",
        ),
      );
  }

  function select(id?: string) {
    active = entries.find((item) => item.id === id) ?? inEra[0];
    const craft = active;
    figure.hidden = true;
    controls.hidden = !craft;
    if (!craft) {
      dossier.replaceChildren(
        element("h2", "", "No fleet records for this era"),
      );
      updateChart();
      return;
    }
    const options = inEra.includes(craft) ? inEra : [craft, ...inEra];
    picker.replaceChildren(
      ...options.map(
        (item) => new Option(item.name, item.id, false, item === craft),
      ),
    );
    const art = shipDrawing(craft.id, craft.name);
    if (art) {
      const caption = element("figcaption", "eyebrow", "Hull study");
      figure.replaceChildren(art, caption);
      figure.hidden = false;
    } else figure.replaceChildren();
    const sheet = describeDossier(craft, "fleet", era, names);
    const details = element("dl", "fleet-spec");
    for (const [key, value] of [
      ["Manufacturer", craft.manufacturer],
      [
        craft.id.startsWith("death-star") ? "Diameter" : "Length",
        craft.lengthM === null ? "Unconfirmed" : dimension(craft.lengthM),
      ],
    ])
      details.append(element("dt", "eyebrow", key), element("dd", "", value));
    sheet.querySelector(".dossier-heading")?.after(details);
    dossier.replaceChildren(sheet);
    updateChart();
  }
  select(initial);
  return select;
}
