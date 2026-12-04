import { readFileSync, writeFileSync } from "node:fs";

const names = ["people", "factions", "worlds", "fleet", "chronicle"];
const sections = Object.fromEntries(
  names.map((name) => [
    name,
    JSON.parse(
      readFileSync(
        new URL("../src/archive/data/" + name + ".json", import.meta.url),
        "utf8",
      ),
    ),
  ]),
);
const refs = new Set(
  names.flatMap((name) => sections[name].map((row) => name + "/" + row.id)),
);
const eras = new Set([
  "dawn",
  "old",
  "high",
  "fall",
  "empire",
  "rebellion",
  "new",
  "first",
  "order",
]);
const errors = [];
const required = (value) =>
  typeof value === "string" && value.trim().length > 0;
const reference = (type, id) =>
  typeof id === "string" && refs.has(type + "/" + id);
let index = [];
for (const type of names) {
  const ids = new Set();
  for (const row of sections[type]) {
    const record = type + "/" + row.id;
    if (!/^[a-z0-9-]+$/.test(row.id) || ids.has(row.id))
      errors.push(record + " has an invalid or repeated ID");
    ids.add(row.id);
    for (const field of ["name", "role", "description"])
      if (!required(row[field])) errors.push(record + " missing " + field);
    if (
      !Array.isArray(row.eras) ||
      !row.eras.length ||
      row.eras.some((era) => !eras.has(era))
    )
      errors.push(record + " has invalid eras");
    if (
      !Array.isArray(row.links) ||
      !row.links.length ||
      row.links.some(
        (item) =>
          !Array.isArray(item) ||
          item.length !== 3 ||
          !reference(item[0], item[1]) ||
          !required(item[2]),
      )
    )
      errors.push(record + " has an invalid or unresolved relation");
    if (
      !Array.isArray(row.sources) ||
      row.sources.length < 2 ||
      row.sources.some((s) => !/^https:\/\/[^/]+\//.test(s))
    )
      errors.push(record + " has insufficient source URLs");
    if (
      type !== "chronicle" &&
      (!Array.isArray(row.appearances) ||
        !row.appearances.length ||
        row.appearances.some((id) => !reference("chronicle", id)))
    )
      errors.push(record + " has an unresolved appearance");
    if (
      type === "people" &&
      (!reference("chronicle", row.firstAppearance) ||
        !Array.isArray(row.affiliations) ||
        row.affiliations.some((id) => !reference("factions", id)))
    )
      errors.push(record + " has an invalid first appearance or affiliation");
    if (
      type === "worlds" &&
      (!required(row.region) ||
        !required(row.planetClass) ||
        (row.grid !== null && !/^[C-U]-\d{1,2}$/.test(row.grid)) ||
        (row.sector !== null && !required(row.sector)) ||
        ((!row.grid || !row.sector) && !required(row.note)))
    )
      errors.push(record + " has invalid cartography");
    if (
      type === "fleet" &&
      (!required(row.manufacturer) ||
        (row.lengthM !== null &&
          (!(typeof row.lengthM === "number") || row.lengthM <= 0)))
    )
      errors.push(record + " has invalid specifications");
    if (
      type === "chronicle" &&
      ((row.year === null
        ? !required(row.note)
        : !Number.isInteger(row.year)) ||
        !/^\d{4}-\d{2}-\d{2}$/.test(row.release) ||
        !Number.isFinite(Date.parse(row.release)))
    )
      errors.push(record + " has an invalid date");
    index.push([type, row.id, row.name]);
  }
}
for (const [type, minimum] of Object.entries({
  people: 120,
  factions: 20,
  worlds: 45,
  fleet: 40,
})) {
  if (sections[type].length < minimum)
    errors.push(type + " has fewer than " + minimum + " entries");
}
if (errors.length) throw new Error(errors.join("\n"));
const indexFile = new URL("../src/archive/data/index.json", import.meta.url);
const serialized = JSON.stringify(index, null, 2) + "\n";
if (process.argv.includes("--write")) writeFileSync(indexFile, serialized);
else if (
  JSON.stringify(JSON.parse(readFileSync(indexFile, "utf8"))) !==
  JSON.stringify(index)
)
  throw new Error(
    "Catalogue index is stale. Use node scripts/catalog-index.mjs --write",
  );
console.log(
  names.map((name) => name + " " + sections[name].length).join(" / "),
);
