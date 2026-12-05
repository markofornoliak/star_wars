import type { EraId } from "./eras";
import type { Route } from "./catalog";

export interface SelectedDate {
  id: string;
  year: number | null;
}

export interface Selection {
  era: number;
  date?: SelectedDate;
}

export function changeEra(state: Selection, era: number) {
  if (state.era !== era) {
    state.era = era;
    state.date = undefined;
  }
}

export function rememberDate(state: Selection, date: SelectedDate) {
  state.date = { id: date.id, year: date.year };
}

// A section change projects the shared date; it never consumes or rewrites it.
export function dateForRoute(state: Selection, route: Route) {
  return route.id || route.section === "home" || route.section === "chronicle"
    ? undefined
    : state.date;
}

export type Axis = "x" | "y" | undefined;

export function lockAxis(dx: number, dy: number, axis: Axis): Axis {
  if (axis) return axis;
  const x = Math.abs(dx);
  const y = Math.abs(dy);
  if (y >= 8 && y >= x) return "y";
  if (x >= 8 && x > y * 1.25) return "x";
}

export function classifySwipe(
  dx: number,
  dy: number,
  duration: number,
): "prev" | "next" | "none" {
  if (
    !Number.isFinite(duration) ||
    duration < 0 ||
    Math.abs(dx) < 40 ||
    Math.abs(dx) <= Math.abs(dy) * 1.25
  )
    return "none";
  return dx < 0 ? "next" : "prev";
}

interface DatedRecord {
  id: string;
  name: string;
  eras: readonly EraId[];
  dates: readonly SelectedDate[];
}

export function nearestRecord<T extends DatedRecord>(
  records: readonly T[],
  era: EraId,
  date: SelectedDate,
) {
  let best: T | undefined;
  let distance = Infinity;
  for (const record of records) {
    if (!record.eras.includes(era)) continue;
    for (const moment of record.dates) {
      if (moment.id === date.id) return { record, exact: true };
      if (date.year === null || moment.year === null) continue;
      const gap = Math.abs(moment.year - date.year);
      if (gap < distance) {
        best = record;
        distance = gap;
      }
    }
  }
  return best ? { record: best, exact: distance === 0 } : undefined;
}
