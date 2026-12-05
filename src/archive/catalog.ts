import type { EraId } from "./eras";

export const sections = [
  "galaxy",
  "people",
  "factions",
  "worlds",
  "fleet",
  "chronicle",
] as const;
export type Section = (typeof sections)[number];
export type Collection = Exclude<Section, "galaxy">;
export type Relation = readonly [Collection, string, string];

export interface RecordEntry {
  readonly id: string;
  readonly name: string;
  readonly role: string;
  readonly eras: readonly EraId[];
  readonly description: string;
  readonly links: readonly Relation[];
  readonly sources: readonly string[];
}

export interface Route {
  section: Section | "home";
  id?: string;
}

const legacy: Record<string, Section> = {
  archive: "chronicle",
  hangar: "fleet",
  factions: "factions",
  galaxy: "galaxy",
  worlds: "worlds",
};

export function parseRoute(hash: string): Route {
  if (!hash.startsWith("#/"))
    return { section: legacy[hash.slice(1)] ?? "home" };
  const [section, id, ...extra] = hash.slice(2).split("/");
  if (
    !sections.includes(section as Section) ||
    extra.length ||
    (id && !/^[a-z0-9-]+$/.test(id))
  ) {
    return { section: "home" };
  }
  return { section: section as Section, id: id || undefined };
}

export const address = (section: Section, id?: string) =>
  `#/${section}${id ? "/" + id : ""}`;

export function navigateRecord(section: Section, id: string) {
  document.dispatchEvent(
    new CustomEvent("saga-record", { detail: address(section, id) }),
  );
}

export function link(label: string, href: string, className = "") {
  const anchor = document.createElement("a");
  anchor.href = href;
  anchor.textContent = label;
  if (className) anchor.className = className;
  return anchor;
}

export function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className = "",
  content = "",
) {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = content;
  return node;
}
