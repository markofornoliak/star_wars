const paths: Record<string, string> = {
  rebel:
    "M60 4 67 22 63 39 74 53C88 44 91 25 86 13 102 23 115 42 115 62 115 91 91 114 60 114S5 91 5 62C5 42 18 23 34 13 29 25 32 44 46 53L57 39 53 22Z",
  empire:
    "M60 6 107 33 107 87 60 114 13 87 13 33ZM60 16 22 38 22 82 60 104 98 82 98 38ZM56 28h8v23l20-12 4 7-20 14 20 13-4 7-20-12v24h-8V68L36 80l-4-7 20-13-20-14 4-7 20 12Z",
  jedi: "M60 5 64 50 72 60 64 64 60 107 56 64 48 60 56 50ZM50 84C24 79 9 55 12 27c6 21 21 35 33 40l4 9C31 71 22 65 15 56c7 18 17 30 39 37Zm20 0c26-5 41-29 38-57-6 21-21 35-33 40l-4 9c18-5 27-11 34-20-7 18-17 30-39 37Z",
  "first-order":
    "M60 4 109 33v54l-49 29L11 87V33Zm0 10L20 38v44l40 24 40-24V38ZM60 22l6 23 15-17-2 23 23-5-17 14 17 14-23-5 2 23-15-17-6 23-6-23-15 17 2-23-23 5 17-14-17-14 23 5-2-23 15 17Z",
  resistance:
    "M60 5 65 23 61 39 73 53C86 42 89 29 84 14c23 13 32 34 31 51-2 28-25 49-55 49S7 93 5 65C4 48 13 27 36 14c-5 15-2 28 11 39l12-14-4-16Z",
};
export function insignia(id: string) {
  const path = paths[id];
  if (!path) return undefined;
  const ns = "http://www.w3.org/2000/svg";
  const seal = document.createElementNS(ns, "svg");
  seal.setAttribute("viewBox", "0 0 120 120");
  seal.setAttribute("aria-hidden", "true");
  seal.classList.add("faction-seal");
  const shape = document.createElementNS(ns, "path");
  shape.setAttribute("d", path);
  shape.setAttribute("fill", "currentColor");
  shape.setAttribute("fill-rule", "evenodd");
  seal.append(shape);
  return seal;
}
