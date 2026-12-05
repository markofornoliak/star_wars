import type { Section } from "./catalog";
import type { EraId } from "./eras";
import type { SelectedDate } from "./selection";
import { nearestRecord } from "./selection";
import { getCollection } from "./records";
import type { Entry } from "./records";
import chronology from "./data/chronicle.json";

type Moment = Entry & SelectedDate;
const moments = chronology as unknown as readonly Moment[];

export async function resolveDate(
  section: Exclude<Section, "chronicle">,
  era: EraId,
  date: SelectedDate,
) {
  const collection = section === "galaxy" ? "worlds" : section;
  const records = (await getCollection(collection)).filter((record) =>
    record.eras.includes(era),
  );
  const inEra = moments.filter((moment) => moment.eras.includes(era));
  const result = nearestRecord(
    records.map((record) => ({
      ...record,
      dates: inEra.filter(
        (moment) =>
          record.appearances?.includes(moment.id) ||
          record.firstAppearance === moment.id ||
          record.links.some(
            ([kind, id]) => kind === "chronicle" && id === moment.id,
          ) ||
          moment.links.some(
            ([kind, id]) => kind === collection && id === record.id,
          ),
      ),
    })),
    era,
    date,
  );
  if (result)
    return {
      id: result.record.id,
      note: result.exact ? "" : "Closest record: " + result.record.name,
    };
  return {
    id: records[0]?.id,
    note: records.length ? "No dated records in this era." : "",
  };
}
