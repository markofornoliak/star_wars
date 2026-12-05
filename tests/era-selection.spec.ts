import { expect, test } from "@playwright/test";
import { parseRoute } from "../src/archive/catalog";
import {
  changeEra,
  dateForRoute,
  rememberDate,
} from "../src/archive/selection";
import type { Selection } from "../src/archive/selection";
import {
  classifySwipe,
  lockAxis,
  startsInSwipeArea,
} from "../src/archive/swipe";
import { nearestRecord, projectDate } from "../src/archive/nearest";

test("swipe classifier locks vertical or horizontal axis and requires 40px", () => {
  expect(lockAxis(5, 3, undefined)).toBeUndefined();
  expect(lockAxis(9, 12, undefined)).toBe("y");
  expect(lockAxis(65, 12, "y")).toBe("y");
  expect(classifySwipe(65, 80, 140)).toBe("none");
  expect(lockAxis(12, 4, undefined)).toBe("x");
  expect(lockAxis(20, 50, "x")).toBe("x");
  expect(classifySwipe(-39, 0, 100)).toBe("none");
  expect(classifySwipe(-40, 0, 100)).toBe("next");
  expect(classifySwipe(40, 10, 100)).toBe("prev");
  expect(classifySwipe(40, 35, 100)).toBe("none");
  expect(classifySwipe(40, 0, -1)).toBe("none");
});

test("touch swipe guard reserves the first and last 20 pixels", () => {
  for (const x of [0, 19, 20, 370, 371, 390])
    expect(startsInSwipeArea(x, 390)).toBe(false);
  for (const x of [21, 195, 369]) expect(startsInSwipeArea(x, 390)).toBe(true);
});

test("nearest record uses only same-era dates, exact events and stable ties", () => {
  const date = { id: "target", year: 5 };
  const records = [
    { id: "outside", name: "Outside", eras: ["new"], dates: [date] },
    {
      id: "earlier",
      name: "Earlier",
      eras: ["rebellion"],
      dates: [{ id: "previous", year: 4 }],
    },
    {
      id: "later",
      name: "Later",
      eras: ["rebellion"],
      dates: [{ id: "later", year: 6 }],
    },
    {
      id: "undated",
      name: "Undated",
      eras: ["rebellion"],
      dates: [{ id: "unknown", year: null }],
    },
  ] as const;
  const inRebellion = { ...date, era: "rebellion" } as const;
  expect(nearestRecord(inRebellion, records)).toEqual(records[1]);
  expect(nearestRecord(inRebellion, [records[2], records[1]])).toEqual(
    records[2],
  );
  expect(projectDate({ ...inRebellion, year: -1 }, records)).toEqual({
    id: "earlier",
    note: "Closest record: Earlier",
  });
  expect(projectDate({ ...inRebellion, year: 12 }, records)).toEqual({
    id: "later",
    note: "Closest record: Later",
  });
  expect(projectDate({ ...date, era: "dawn" }, records)).toEqual({
    id: undefined,
    note: "",
  });
  const exact = {
    id: "exact",
    name: "Exact",
    eras: ["rebellion"],
    dates: [date],
  } as const;
  expect(nearestRecord(inRebellion, [...records, exact])).toEqual(exact);
  expect(projectDate(inRebellion, [...records, exact])).toEqual({
    id: "exact",
    note: "",
  });
  expect(
    nearestRecord({ ...inRebellion, id: "same-year", year: 4 }, records),
  ).toEqual(records[1]);
  expect(nearestRecord({ ...date, era: "dawn" }, records)).toBeUndefined();
  expect(
    nearestRecord({ ...inRebellion, id: "missing", year: null }, records),
  ).toBeUndefined();
});

test("era and date persist across section changes and explicit links", () => {
  const state: Selection = { era: 5 };
  const date = { id: "battle-jakku", year: 5 };
  rememberDate(state, date);
  for (const section of ["galaxy", "people", "factions", "worlds", "fleet"]) {
    expect(dateForRoute(state, parseRoute("#/" + section))).toEqual(date);
    expect(state).toEqual({ era: 5, date });
  }
  expect(dateForRoute(state, parseRoute("#/people/luke"))).toBeUndefined();
  expect(dateForRoute(state, parseRoute("#/chronicle"))).toBeUndefined();
  expect(state.date).toEqual(date);
  changeEra(state, 5);
  expect(state.date).toEqual(date);
  changeEra(state, 6);
  expect(state).toEqual({ era: 6, date: undefined });
});
