export type Axis = "x" | "y" | undefined;

export function startsInSwipeArea(x: number, width: number) {
  return x > 20 && x < width - 20;
}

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
