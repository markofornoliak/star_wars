import { address, element, link } from "./catalog";
import type { Collection } from "./catalog";

let mounted = false;
const labels: Record<Collection, string> = {
  people: "People",
  factions: "Factions",
  worlds: "Worlds",
  fleet: "Fleet",
  chronicle: "Chronicle",
};
type SearchRow = readonly [Collection, string, string];
const searchData = import("./data/index.json");

export function mountSearch() {
  if (mounted) return;
  mounted = true;
  const button = document.querySelector<HTMLButtonElement>("#search-open")!;
  const modal = element("dialog", "search-panel");
  modal.setAttribute("aria-labelledby", "search-title");
  const header = element("div", "search-head");
  const title = element("h2", "", "Search the saga");
  title.id = "search-title";
  const close = element("button", "", "Close");
  close.type = "button";
  close.onclick = () => modal.close();
  header.append(title, close);
  const label = element(
    "label",
    "sr-only",
    "Search for a person, world, faction, ship or story",
  );
  label.htmlFor = "saga-query";
  const input = element("input");
  input.id = "saga-query";
  input.type = "search";
  input.placeholder = "Name, ship or story";
  const results = element("nav", "search-results");
  results.setAttribute("aria-label", "Search results");
  const status = element("p", "filter-status");
  status.setAttribute("role", "status");
  modal.append(header, label, input, status, results);
  document.body.append(modal);
  let entries: readonly SearchRow[] = [];
  const normalized = (value: string) =>
    value
      .normalize("NFD")
      .toLowerCase()
      .replace(/\p{Diacritic}/gu, "")
      .replace(/[’']/g, "")
      .trim();
  const search = () => {
    const query = normalized(input.value);
    const matches = query
      ? entries
          .filter(
            ([, id, name]) =>
              normalized(name).includes(query) || id.includes(query),
          )
          .slice(0, 12)
      : [];
    status.textContent =
      query && !matches.length ? "No records match the search" : "";
    results.replaceChildren(
      ...matches.map(([kind, id, name]) => {
        const result = link(name, address(kind, id), "record-row");
        result.append(element("span", "relation-type", labels[kind]));
        return result;
      }),
    );
  };
  input.addEventListener("input", search);
  results.addEventListener("click", (event) => {
    if ((event.target as Element).closest("a")) modal.close();
  });
  modal.addEventListener("close", () => button.focus({ preventScroll: true }));
  document.addEventListener("keydown", (event) => {
    if (
      event.key === "/" &&
      !modal.open &&
      !(event.target as Element).closest(
        "input,textarea,select,[contenteditable]",
      )
    ) {
      event.preventDefault();
      button.click();
    }
  });
  button.addEventListener("click", () => {
    modal.showModal();
    input.focus();
    if (!entries.length)
      void searchData.then((data) => {
        entries = data.default as unknown as readonly SearchRow[];
        search();
      });
  });
}
