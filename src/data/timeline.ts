export interface TimelineRecord {
  id: string;
  category: "SKYWALKER SAGA" | "SELECTED SERIES";
  year: number;
  title: string;
  description: string;
  episode?: string;
}

export const TIMELINE: TimelineRecord[] = [
  {
    id: "episode-1",
    category: "SKYWALKER SAGA",
    episode: "EPISODE I",
    year: 1999,
    title: "The Phantom Menace",
    description:
      "Anakin Skywalker meets Qui-Gon Jinn on Tatooine as the Trade Federation blockades Naboo.",
  },
  {
    id: "episode-2",
    category: "SKYWALKER SAGA",
    episode: "EPISODE II",
    year: 2002,
    title: "Attack of the Clones",
    description:
      "Obi-Wan discovers a clone army on Kamino while Anakin and Padmé grow closer.",
  },
  {
    id: "episode-3",
    category: "SKYWALKER SAGA",
    episode: "EPISODE III",
    year: 2005,
    title: "Revenge of the Sith",
    description:
      "Palpatine orders the destruction of the Jedi and Anakin becomes Darth Vader.",
  },
  {
    id: "episode-4",
    category: "SKYWALKER SAGA",
    episode: "EPISODE IV",
    year: 1977,
    title: "A New Hope",
    description:
      "Luke Skywalker joins the Rebel Alliance and destroys the Death Star at Yavin.",
  },
  {
    id: "episode-5",
    category: "SKYWALKER SAGA",
    episode: "EPISODE V",
    year: 1980,
    title: "The Empire Strikes Back",
    description:
      "Imperial forces attack Hoth, and Luke confronts Vader in Cloud City.",
  },
  {
    id: "episode-6",
    category: "SKYWALKER SAGA",
    episode: "EPISODE VI",
    year: 1983,
    title: "Return of the Jedi",
    description:
      "The Rebels destroy the second Death Star during the Battle of Endor.",
  },
  {
    id: "episode-7",
    category: "SKYWALKER SAGA",
    episode: "EPISODE VII",
    year: 2015,
    title: "The Force Awakens",
    description:
      "Rey encounters Finn and BB-8 as the First Order threatens the New Republic.",
  },
  {
    id: "episode-8",
    category: "SKYWALKER SAGA",
    episode: "EPISODE VIII",
    year: 2017,
    title: "The Last Jedi",
    description:
      "Rey seeks Luke on Ahch-To while the Resistance flees the First Order.",
  },
  {
    id: "episode-9",
    category: "SKYWALKER SAGA",
    episode: "EPISODE IX",
    year: 2019,
    title: "The Rise of Skywalker",
    description:
      "Rey confronts Palpatine on Exegol as the Resistance gathers its fleet.",
  },
  {
    id: "series-clone-wars",
    category: "SELECTED SERIES",
    year: 2008,
    title: "The Clone Wars",
    description:
      "Anakin and Ahsoka fight alongside the clone army during the Clone Wars.",
  },
  {
    id: "series-rebels",
    category: "SELECTED SERIES",
    year: 2014,
    title: "Star Wars Rebels",
    description: "Ezra Bridger joins the crew of the Ghost on Lothal.",
  },
  {
    id: "series-mandalorian",
    category: "SELECTED SERIES",
    year: 2019,
    title: "The Mandalorian",
    description: "Din Djarin becomes the protector of Grogu.",
  },
  {
    id: "series-bad-batch",
    category: "SELECTED SERIES",
    year: 2021,
    title: "The Bad Batch",
    description: "Clone Force 99 flees the Empire after Order 66.",
  },
  {
    id: "series-andor",
    category: "SELECTED SERIES",
    year: 2022,
    title: "Andor",
    description:
      "Cassian Andor becomes involved in the early rebellion against the Empire.",
  },
  {
    id: "series-ahsoka",
    category: "SELECTED SERIES",
    year: 2023,
    title: "Ahsoka",
    description: "Ahsoka Tano searches for Grand Admiral Thrawn.",
  },
  {
    id: "series-maul",
    category: "SELECTED SERIES",
    year: 2026,
    title: "Maul – Shadow Lord",
    description: "The series follows Maul after the Clone Wars.",
  },
];
