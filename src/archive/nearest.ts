import type { EraId } from "./eras";
import type { SelectedDate } from "./selection";

interface DatedRecord {
  id: string;
  name: string;
  eras: readonly EraId[];
  dates: readonly SelectedDate[];
}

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
