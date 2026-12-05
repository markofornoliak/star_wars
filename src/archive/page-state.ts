export interface SectionOffset<T> {
  section: T;
  top: number;
}

export function sectionAtOffset<T>(
  offsets: readonly SectionOffset<T>[],
  position: number,
) {
  let active: T | undefined;
  for (const { section, top } of offsets) {
    if (top > position) break;
    active = section;
  }
  return active;
}

export interface HeaderState {
  hidden: boolean;
  position: number;
  pivot: number;
  direction: number;
}

export function headerVisibility(
  state: HeaderState,
  position: number,
  mobile: boolean,
  locked: boolean,
  focused: boolean,
): HeaderState {
  const change = Math.sign(position - state.position);
  const direction = change || state.direction;
  const pivot =
    change && change !== state.direction ? state.position : state.pivot;
  let hidden = state.hidden;
  if (!mobile || locked || focused || position <= 64) hidden = false;
  else if (Math.abs(position - pivot) >= 8) hidden = direction > 0;
  return { hidden, position, pivot, direction };
}

export function visibleRecordIds(
  ids: readonly string[],
  selected: string | undefined,
  expanded: boolean,
  matches?: ReadonlySet<string>,
) {
  const showing = matches
    ? ids.filter((id) => matches.has(id))
    : expanded
      ? [...ids]
      : ids.slice(0, 10);
  if (selected && !showing.includes(selected) && ids.includes(selected))
    showing.push(selected);
  return new Set(showing);
}
