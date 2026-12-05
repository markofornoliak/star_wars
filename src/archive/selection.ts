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
