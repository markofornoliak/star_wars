export const eras = [
  {
    id: "dawn",
    name: "Dawn of the Jedi",
    dates: "Ancient history",
    accent: "#d5c6a9",
    shade: "#9b7955",
    title: "Dawn of the Jedi",
    line: "Before the Order stood watch over the Republic, the first Jedi had to decide what their power was for.",
  },
  {
    id: "old",
    name: "The Old Republic",
    dates: "Ancient history–500 BBY",
    accent: "#cbb892",
    shade: "#a4774d",
    title: "The Old Republic",
    line: "The ancient Republic and its Jedi endured a struggle with the Sith that left its marks on worlds such as Malachor.",
  },
  {
    id: "high",
    name: "The High Republic",
    dates: "500–100 BBY",
    accent: "#dbc691",
    shade: "#a28c51",
    title: "The High Republic",
    line: "At the frontier of the Republic, Jedi outposts answered to Coruscant and to the communities that depended on them.",
  },
  {
    id: "fall",
    name: "Fall of the Jedi",
    dates: "100–19 BBY",
    accent: "#e4a77d",
    shade: "#b77149",
    title: "Fall of the Jedi",
    line: "The blockade of Naboo exposed a Senate unable to defend one of its own worlds. On Tatooine, a Jedi found Anakin Skywalker.",
  },
  {
    id: "empire",
    name: "Reign of the Empire",
    dates: "18–1 BBY",
    accent: "#d6c6b5",
    shade: "#718490",
    title: "Reign of the Empire",
    line: "On Ferrix, a murder investigation drew the Empire into a town whose dead were buried inside its walls.",
  },
  {
    id: "rebellion",
    name: "Age of Rebellion",
    dates: "0–5 ABY",
    accent: "#ecc48d",
    shade: "#b5743c",
    title: "The Saga\nin Order",
    line: "At Yavin, the Rebel Alliance destroyed the first Death Star. The years before and after that battle mark the galaxy’s history.",
  },
  {
    id: "new",
    name: "The New Republic",
    dates: "6–27 ABY",
    accent: "#a9c7bc",
    shade: "#587d79",
    title: "The New Republic",
    line: "A government rebuilt itself in the Core while Mandalorians, bounty hunters and Imperial remnants fought over the frontier.",
  },
  {
    id: "first",
    name: "Rise of the First Order",
    dates: "28–35 ABY",
    accent: "#e5afb0",
    shade: "#9c5059",
    title: "Rise of the\nFirst Order",
    line: "Leia Organa raised a Resistance as the First Order gathered its strength beyond the New Republic’s reach.",
  },
  {
    id: "order",
    name: "New Jedi Order",
    dates: "After 35 ABY",
    accent: "#d1d1b3",
    shade: "#81886f",
    title: "New Jedi Order",
    line: "Beyond Exegol, Rey carries the inheritance of the Jedi into an era Lucasfilm has announced.",
  },
] as const;

export const defaultEra = 5;
export type EraId = (typeof eras)[number]["id"];
export function galacticYear(year: number) {
  return year < 0 ? `${-year} BBY` : `${year} ABY`;
}
