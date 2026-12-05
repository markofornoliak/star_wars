import { expect, test } from "@playwright/test";
import { parseRoute } from "../src/archive/catalog";
import {
  headerVisibility,
  sectionAtOffset,
  visibleRecordIds,
} from "../src/archive/page-state";

test("scrollspy selects the last section whose offset has been reached", () => {
  const starts = [
    { section: "galaxy", top: 500 },
    { section: "people", top: 1200 },
    { section: "fleet", top: 2100 },
  ];
  expect(sectionAtOffset(starts, 499)).toBeUndefined();
  expect(sectionAtOffset(starts, 500)).toBe("galaxy");
  expect(sectionAtOffset(starts, 1640)).toBe("people");
  expect(sectionAtOffset(starts, 2100)).toBe("fleet");
});

test("routing accepts section and record links and the original aliases", () => {
  expect(parseRoute("#/fleet")).toEqual({ section: "fleet", id: undefined });
  expect(parseRoute("#/people/luke")).toEqual({
    section: "people",
    id: "luke",
  });
  expect(parseRoute("#hangar")).toEqual({ section: "fleet" });
  expect(parseRoute("#archive")).toEqual({ section: "chronicle" });
  expect(parseRoute("#/people/luke/unexpected")).toEqual({ section: "home" });
});

test("the header stays stable across short reversals and reveals on focus or navigation", () => {
  const start = { hidden: false, position: 0, pivot: 0, direction: 0 };
  const at64 = headerVisibility(start, 64, true, false, false);
  expect(at64.hidden).toBe(false);
  const hidden = headerVisibility(at64, 65, true, false, false);
  expect(hidden.hidden).toBe(true);
  expect(headerVisibility(hidden, 63, true, false, false).hidden).toBe(false);
  const down = headerVisibility(hidden, 100, true, false, false);
  const shortUp = headerVisibility(down, 96, true, false, false);
  expect(shortUp.hidden).toBe(true);
  expect(headerVisibility(shortUp, 91, true, false, false).hidden).toBe(false);
  expect(headerVisibility(down, 140, true, true, false).hidden).toBe(false);
  expect(headerVisibility(down, 140, true, false, true).hidden).toBe(false);
  expect(headerVisibility(down, 140, false, false, false).hidden).toBe(false);
});

test("the first ten, the chosen record and results from the complete list remain available", () => {
  const ids = Array.from({ length: 14 }, (_, i) => String(i + 1));
  expect([...visibleRecordIds(ids, "2", false)]).toEqual(ids.slice(0, 10));
  expect([...visibleRecordIds(ids, "14", false)]).toEqual([
    ...ids.slice(0, 10),
    "14",
  ]);
  expect([...visibleRecordIds(ids, "14", true)]).toEqual(ids);
  expect([...visibleRecordIds(ids, "14", false, new Set(["11", "5"]))]).toEqual(
    ["5", "11", "14"],
  );
  expect([...visibleRecordIds([], undefined, false)]).toEqual([]);
});
