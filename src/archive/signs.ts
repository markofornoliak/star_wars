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
// Original editorial emblems for dossiers without an existing seal.
const dossierMarks: Record<string, string> = {
  republic: "M20 78h80v10H20zM29 56h62v10H29zM40 36h40v10H40zM33 95h54v8H33z",
  sith: "M59 13 92 61 59 107 29 61zm0 20L40 61l19 28 20-28zM56 46h7v30h-7z",
  separatists:
    "M14 30h22v22H14zM51 18h18v18H51zM84 30h22v22H84zM25 67h12v24H25zM83 67h12v24H83zM48 54h24v36H48z",
  "trade-federation":
    "M19 30h82v11H19zM19 49h17v44H19zM84 49h17v44H84zM49 66h22v22H49z",
  "banking-clan":
    "M22 84h76v12H22zM30 50h14v26H30zM53 30h14v46H53zM76 42h14v34H76z",
  "clone-army":
    "M24 37h15v46H24zM52 37h15v46H52zM80 37h15v46H80zM24 28h71v5H24z",
  inquisitorius:
    "M59 12 99 59 59 106 21 59zm0 18L36 59l23 29 24-29zM54 43h10v32H54z",
  "hutt-cartel":
    "M19 43h31v13H19zM41 54h38v13H41zM70 65h31v13H70zM18 45h12v34H18zM89 43h12v34H89z",
  guild:
    "M16 40 56 60 16 80v-12l21-8-21-8zM73 33h14v14H73zM73 54h30v12H73zM73 73h22v12H73z",
  "crimson-dawn": "M18 74h84v9H18zM37 67l23-30 23 30zM57 18h6v13h-6z",
  "black-sun":
    "M60 17 70 48 101 60 70 72 60 103 50 72 19 60 50 48zM60 48 49 60 60 72 71 60z",
  pykes:
    "M20 33h23v10H20zM48 53h23v10H48zM76 74h23v10H76zM33 44h7v17h-7zM61 65h7v17h-7z",
  "death-watch":
    "M20 31 60 50 100 31v14L60 66 20 45zM30 64l30 17 30-17v13L60 95 30 77z",
  clans:
    "M20 30h15v30H20zM85 30h15v30H85zM49 22h22v21H49zM22 68l38 23 38-23v14L60 105 22 82z",
  nightsisters:
    "M60 20 67 34 60 48 53 34zM28 52l9 15-9 15-9-15zM92 52l9 15-9 15-9-15zM60 72l12 15-12 15-12-15z",
  gungans:
    "M18 71l18-13 22 12 21-12 23 13v12L79 70 58 82 36 70 18 83zM48 31h24v23H48zm8 7v9h8v-9z",
  ewoks:
    "M55 17h10v79H55zM28 38l9-5 24 28-8 7zM91 31l7 7-35 33-7-8zM32 80h56v8H32z",
  wookiees: "M19 73h82v9H19zM29 56h62v10H29zM44 39h32v10H44zM55 23h10v14H55z",
  "new-republic":
    "M19 84h82v10H19zM30 66h60v10H30zM39 47h42v10H39zM55 25h10v15H55z",
  "knights-ren": "M23 87l43-65 9 6-43 65zM47 91l39-59 9 6-39 59z",
  "final-order": "M18 31h84L60 97zM38 43l22 36 22-36zM56 45h8v21h-8z",
  partisans:
    "M18 80l39-53 12 16-8 10-4-6-27 33zM50 80l27-36 25 36H89L77 62 63 80z",
  guardians:
    "M23 68v24h74V68h-9v15H32V68zM32 60l28-34 28 34-7 6-21-25-21 25zM56 58h8v19h-8z",
  "new-mandalorians":
    "M18 78l22-43h10L28 78zM52 78l22-43h10L62 78zM39 83h65v9H39z",
  isb: "M21 25h78v12H21zM21 52h47v11H21zM21 76h78v12H21zM78 52h21v11H78z",
  "bad-batch":
    "M22 34h17v21H22zM51 48h17v21H51zM80 62h17v21H80zM23 69h16v16H23z",
  "cloud-riders":
    "M18 71h23l15-18h43v9H60L46 80H18zM28 52h18l15-17h39v9H65L50 61H28z",
};
export function insignia(id: string) {
  const path = paths[id] ?? dossierMarks[id];
  if (!path) return undefined;
  const ns = "http://www.w3.org/2000/svg";
  const seal = document.createElementNS(ns, "svg");
  seal.setAttribute("viewBox", "0 0 120 120");
  seal.setAttribute("aria-hidden", "true");
  seal.classList.add("faction-seal");
  if (dossierMarks[id]) seal.dataset.editorialEmblem = id;
  const shape = document.createElementNS(ns, "path");
  shape.setAttribute("d", path);
  shape.setAttribute("fill", "currentColor");
  shape.setAttribute("fill-rule", "evenodd");
  seal.append(shape);
  return seal;
}
