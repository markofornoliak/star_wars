import { CHARACTERS, FACTIONS } from "../data/characters";
import { PLANETS } from "../data/planets";
import { SHIPS } from "../data/ships";
import { SYSTEMS } from "../data/systems";
import { TIMELINE } from "../data/timeline";
import type { Section } from "./catalog";

export function legacyRecords(section: Section) {
  switch (section) {
    case "galaxy":
      return SYSTEMS.map((item) => ({
        id: item.id,
        name: item.name,
        role: item.region,
        description: item.detail,
      }));
    case "people":
      return CHARACTERS.map((item) => ({
        id: item.id,
        name: item.name,
        role: item.role,
        description: item.bio,
      }));
    case "factions":
      return FACTIONS.map((item) => ({
        id: item.id,
        name: item.name,
        role: "Affiliation",
        description: item.description,
      }));
    case "worlds":
      return PLANETS.map((item) => ({
        id: item.id,
        name: item.name,
        role: item.region,
        description: item.description,
      }));
    case "fleet":
      return SHIPS.map((item) => ({
        id: item.id,
        name: item.name,
        role: item.role,
        description: item.description,
      }));
    case "chronicle":
      return TIMELINE.map((item, index) => ({
        id: "release-" + index,
        name: item.title,
        role: String(item.year),
        description: item.description,
      }));
  }
}
