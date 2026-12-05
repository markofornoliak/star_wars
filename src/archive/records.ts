import { address, element, link } from "./catalog";
import type { Collection, RecordEntry, Relation } from "./catalog";
import { eras } from "./eras";
import type { EraId } from "./eras";
import { insignia } from "./signs";
import { visibleRecordIds } from "./page-state";
import "./records.css";

export interface Entry extends RecordEntry {
  readonly appearances?: readonly string[];
  readonly firstAppearance?: string;
  readonly affiliations?: readonly string[];
  readonly note?: string;
}

type NameIndex = readonly [Collection, string, string][];
let indexPromise: Promise<Map<string, string>> | undefined;
export function getNames() {
  indexPromise ??= import("./data/index.json").then(
    ({ default: data }) =>
      new Map(
        (data as unknown as NameIndex).map(([kind, id, name]) => [
          kind + "/" + id,
          name,
        ]),
      ),
  );
  return indexPromise;
}

export const collectionLoaders = {
  people: () => import("./data/people.json"),
  factions: () => import("./data/factions.json"),
  worlds: () => import("./data/worlds.json"),
  fleet: () => import("./data/fleet.json"),
  chronicle: () => import("./data/chronicle.json"),
};

const namesOfCollections: Record<Collection, string> = {
  people: "People",
  factions: "Factions",
  worlds: "Worlds",
  fleet: "Fleet",
  chronicle: "Chronicle",
};

export async function getCollection(section: Collection) {
  const { default: rows } = await collectionLoaders[section]();
  return rows as unknown as readonly Entry[];
}

export function searchForm(section: Collection) {
  const form = element("div", "dossier-filter");
  const label = element(
    "label",
    "sr-only",
    "Filter " + namesOfCollections[section],
  );
  label.htmlFor = "record-filter-" + section;
  const input = element("input");
  input.type = "search";
  input.id = label.htmlFor;
  input.placeholder = "Filter " + namesOfCollections[section].toLowerCase();
  input.autocomplete = "off";
  form.append(label, input);
  return { form, input };
}

const normalize = (s: string) =>
  s
    .normalize("NFD")
    .toLowerCase()
    .replace(/\p{Diacritic}/gu, "")
    .replace(/[’']/g, "");
const kindLabel: Record<Collection, string> = {
  people: "People",
  factions: "Factions",
  worlds: "Worlds",
  fleet: "Fleet",
  chronicle: "Chronicle",
};

export function makeRelationList(
  relations: readonly Relation[],
  index: ReadonlyMap<string, string>,
  heading = "Connected records",
) {
  const group = element("section", "dossier-links");
  const list = element("ul");
  for (const [kind, id, relation] of relations) {
    const row = element("li");
    const anchor = link(index.get(kind + "/" + id) ?? id, address(kind, id));
    anchor.append(
      element(
        "span",
        "relation-type",
        relation === "Related record" ||
          relation.startsWith("Related ") ||
          relation === "Connected record"
          ? kindLabel[kind]
          : relation,
      ),
    );
    row.append(anchor);
    list.append(row);
  }
  group.append(element("h3", "eyebrow", heading), list);
  return group;
}

const specificRelations: Record<string, string> = {
  "luke/tatooine": "Raised on",
  "luke/x-wing": "Flew",
  "luke/vader": "Father",
  "han/falcon": "Flew",
  "han/chewbacca": "Copilot",
  "leia/alderaan": "Homeworld",
  "vader/anakin": "Former identity",
  "anakin/vader": "Later identity",
  "anakin/padme": "Spouse",
  "padme/anakin": "Spouse",
  "padme/leia": "Daughter",
  "padme/naboo": "Represented",
  "wicket/endor": "Homeworld",
  "cassian/jyn": "Fought beside",
  "cassian/luthen": "Recruited by",
  "palpatine/exegol": "Returned on",
  "din/razor-crest": "Flew",
  "din/grogu": "Adopted",
  "bo-katan/mandalore": "Led the return to",
  "hera/ghost": "Commanded",
  "boba/firespray": "Flew",
  "x-wing/luke": "Flown by",
  "falcon/han": "Flown by",
  "falcon/lando": "Flown by",
  "hoth/at-at": "Attacked by",
  "rebel/mon": "Led by",
  "empire/palpatine": "Founded by",
};

export function describeDossier(
  entry: Entry,
  section: Collection,
  era: EraId,
  index: ReadonlyMap<string, string>,
) {
  const sheet = element("article", "record-sheet dossier");
  const header = element("header", "dossier-heading");
  header.append(
    element("p", "eyebrow", entry.role),
    element("h2", "", entry.name),
  );
  if (section === "factions") {
    const seal = insignia(entry.id);
    if (seal) header.append(seal);
  }
  const span = element("div", "dossier-era");
  span.append(element("span", "eyebrow", "Era record"));
  const eraList = element("span", "dossier-era-list");
  for (const activeEra of eras.filter((slot) => entry.eras.includes(slot.id))) {
    const chip = element("span", "", activeEra.name);
    if (activeEra.id === era) chip.setAttribute("aria-current", "true");
    eraList.append(chip);
  }
  span.append(eraList);
  sheet.append(
    header,
    span,
    element("p", "record-description", entry.description),
  );
  const links: Relation[] = [
    ...(entry.firstAppearance
      ? [
          [
            "chronicle",
            entry.firstAppearance,
            "First canon screen appearance",
          ] as const,
        ]
      : []),
    ...(entry.affiliations?.map(
      (id) => ["factions", id, "Affiliated with"] as const,
    ) ?? []),
    ...entry.links.map(
      ([kind, id, label]) =>
        [kind, id, specificRelations[entry.id + "/" + id] ?? label] as const,
    ),
  ];
  if (!entry.firstAppearance && entry.appearances) {
    links.push(
      ...entry.appearances.map(
        (id) => ["chronicle", id, "Appears in"] as const,
      ),
    );
  }
  if (links.length) sheet.append(makeRelationList(links, index));
  if (entry.note) sheet.append(element("p", "record-note", entry.note));
  const citations = element("details", "record-sources");
  citations.append(element("summary", "", "Sources"));
  const items = element("ul");
  for (const source of entry.sources) {
    const row = element("li");
    const domain = new URL(source).hostname;
    row.append(link(domain, source));
    items.append(row);
  }
  citations.append(items);
  sheet.append(citations);
  return sheet;
}

export function mountRecords(
  body: HTMLElement,
  section: Collection,
  entries: readonly Entry[],
  era: EraId,
  index: ReadonlyMap<string, string>,
  id?: string,
) {
  body.classList.add("dossier-deck");
  const rail = element("aside", "directory");
  const { form, input } = searchForm(section);
  const list = element("nav", "record-list");
  list.id = section + "-records";
  list.setAttribute("aria-label", namesOfCollections[section] + " in this era");
  const status = element("p", "filter-status");
  status.setAttribute("role", "status");
  const toggle = element("button", "mode-button directory-toggle");
  toggle.type = "button";
  toggle.setAttribute("aria-controls", list.id);
  rail.append(form, status, list, toggle);

  const records = entries.filter((entry) => entry.eras.includes(era));
  const rows = new Map<string, { node: HTMLAnchorElement; search: string }>();
  function add(entry: Entry, outside = false) {
    const node = link(entry.name, address(section, entry.id), "record-row");
    rows.set(entry.id, {
      node,
      search: normalize(
        [
          entry.name,
          entry.role,
          ...(entry.affiliations?.map((id) => index.get("factions/" + id)) ??
            []),
        ].join(" "),
      ),
    });
    if (outside) list.prepend(node);
    else list.append(node);
  }
  for (const entry of records) add(entry);
  const ids = records.map((entry) => entry.id);
  const view = element("div", "dossier-view");
  body.append(rail, view);
  let shown: Entry | undefined;
  let initialized = false;
  let expanded = false;
  let outside: Entry | undefined;

  function filter() {
    const query = normalize(input.value.trim());
    body.classList.toggle("directory-filtering", Boolean(query));
    const matches = query
      ? new Set(ids.filter((id) => rows.get(id)!.search.includes(query)))
      : undefined;
    const visible = visibleRecordIds(ids, shown?.id, expanded, matches);
    if (outside) visible.add(outside.id);
    for (const [id, { node }] of rows) node.hidden = !visible.has(id);
    toggle.hidden = Boolean(query) || records.length <= 10;
    toggle.textContent = expanded
      ? "Show fewer"
      : `Show all (${records.length})`;
    toggle.setAttribute("aria-expanded", String(expanded));
    const count = matches?.size ?? records.length;
    status.textContent =
      count === 0
        ? "No records match"
        : `${count} ${count === 1 ? "record" : "records"} in this era`;
  }
  toggle.onclick = () => {
    expanded = !expanded;
    filter();
  };
  input.addEventListener("input", filter);
  function select(id?: string) {
    const selected = entries.find((entry) => entry.id === id) ?? records[0];
    if (initialized && selected === shown) return;
    initialized = true;
    if (shown) rows.get(shown.id)?.node.removeAttribute("aria-current");
    if (outside) {
      rows.get(outside.id)?.node.remove();
      rows.delete(outside.id);
      outside = undefined;
    }
    shown = selected;
    if (selected) {
      if (!rows.has(selected.id)) {
        outside = selected;
        add(selected, true);
      }
      if (ids.indexOf(selected.id) >= 10) expanded = true;
      rows.get(selected.id)?.node.setAttribute("aria-current", "location");
      view.replaceChildren(describeDossier(selected, section, era, index));
    } else {
      const blank = element("article", "record-sheet");
      blank.append(
        element("h2", "", "No records in this era"),
        element(
          "p",
          "record-description",
          "Use the era rail to consult another period.",
        ),
      );
      view.replaceChildren(blank);
    }
    filter();
    if (selected && ids.indexOf(selected.id) >= 10) {
      const row = rows.get(selected.id)!.node;
      requestAnimationFrame(() => {
        if (shown !== selected || row.hidden || !row.isConnected) return;
        const overflow =
          row.getBoundingClientRect().bottom -
          list.getBoundingClientRect().bottom;
        if (overflow > 0) list.scrollTop += overflow;
      });
    }
  }
  select(id);
  return (next?: string, reveal = true) => {
    if (input.value) {
      input.value = "";
      filter();
    }
    select(next);
    if (reveal && matchMedia("(max-width: 768px)").matches) {
      view.scrollIntoView({ block: "start" });
      view.querySelector<HTMLElement>("h2")?.setAttribute("tabindex", "-1");
      view.querySelector<HTMLElement>("h2")?.focus({ preventScroll: true });
    }
  };
}
