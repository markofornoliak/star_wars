import { classifySwipe, lockAxis, startsInSwipeArea } from "./swipe";
import type { Axis } from "./swipe";

export function bindEraGestures(
  slider: HTMLInputElement,
  current: () => number,
  select: (index: number) => void,
) {
  const rail = slider.parentElement!;
  const surfaces = [
    document.querySelector<HTMLElement>(".transport")!,
    document.querySelector<HTMLElement>("#docket")!,
    document.querySelector<HTMLElement>(".shot-copy")!,
  ];
  for (const side of ["before", "after"]) {
    const track = document.createElement("span");
    track.className = "era-touch-track " + side;
    track.setAttribute("aria-hidden", "true");
    rail.append(track);
  }
  for (const surface of surfaces) {
    let start:
      | {
          id: number;
          x: number;
          y: number;
          time: number;
          axis: Axis;
          track: boolean;
        }
      | undefined;
    let suppress = false;
    surface.addEventListener("pointerdown", (event) => {
      suppress = false;
      const target = event.target as HTMLElement;
      if (
        !event.isPrimary ||
        event.button !== 0 ||
        target === slider ||
        (event.pointerType === "touch" &&
          !startsInSwipeArea(
            event.clientX,
            document.documentElement.clientWidth,
          )) ||
        !target.closest(".transport-rail, .clock, .scene-title, .shot-copy")
      )
        return;
      start = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        time: event.timeStamp,
        axis: undefined,
        track: target.classList.contains("era-touch-track"),
      };
      target.setPointerCapture(event.pointerId);
    });
    surface.addEventListener("pointermove", (event) => {
      if (start?.id !== event.pointerId) return;
      start.axis = lockAxis(
        event.clientX - start.x,
        event.clientY - start.y,
        start.axis,
      );
    });
    surface.addEventListener("pointercancel", () => {
      start = undefined;
    });
    surface.addEventListener("pointerup", (event) => {
      if (start?.id !== event.pointerId) return;
      const dx = event.clientX - start.x;
      const dy = event.clientY - start.y;
      const axis = lockAxis(dx, dy, start.axis);
      const direction =
        axis === "x"
          ? classifySwipe(dx, 0, event.timeStamp - start.time)
          : "none";
      if (direction !== "none") {
        suppress = true;
        select(current() + (direction === "next" ? 1 : -1));
      } else if (start.track && Math.abs(dx) < 8 && Math.abs(dy) < 8) {
        const { left, width } = slider.getBoundingClientRect();
        select(
          Math.round(
            ((event.clientX - left - 5.5) / (width - 11)) * Number(slider.max),
          ),
        );
        slider.focus({ preventScroll: true });
      } else if (axis) {
        suppress = true;
      }
      start = undefined;
    });
    surface.addEventListener(
      "click",
      (event) => {
        if (suppress && event.detail) {
          event.preventDefault();
          event.stopImmediatePropagation();
        }
        suppress = false;
      },
      true,
    );
  }
}
