import type { EraId } from "./eras";
import type { SelectedDate } from "./selection";

interface DatedRecord {
  id: string;
  name: string;
  eras: readonly EraId[];
  dates: readonly SelectedDate[];
}

// Chronicle dates are its own galactic years. People, Factions, Worlds and
// Fleet use in-era Chronicle appearances, first appearances and links in
// either direction. Galaxy projects the same dates as Worlds. Release dates
// are display-only. Exact event IDs take priority, then absolute year distance.
// Equal distances keep the earlier record in catalog order.
export function nearestRecord<T extends DatedRecord>(
  date: SelectedDate & { era: EraId },
  records: readonly T[],
) {
  let best: T | undefined;
  let distance = Infinity;
  for (const record of records) {
    if (!record.eras.includes(date.era)) continue;
    for (const moment of record.dates) {
      if (moment.id === date.id) return record;
      if (date.year === null || moment.year === null) continue;
      const gap = Math.abs(moment.year - date.year);
      if (gap < distance) {
        best = record;
        distance = gap;
      }
    }
  }
  return best;
}

export function projectDate(
  date: SelectedDate & { era: EraId },
  records: readonly DatedRecord[],
) {
  const match = nearestRecord(date, records);
  if (!match) {
    const first = records.find((record) => record.eras.includes(date.era));
    return {
      id: first?.id,
      note: first ? "No dated records in this era." : "",
    };
  }
  const exact = match.dates.some(
    (moment) =>
      moment.id === date.id ||
      (date.year !== null && moment.year === date.year),
  );
  return { id: match.id, note: exact ? "" : "Closest record: " + match.name };
}
