export const PLANETS = [
  {
    id: "tatooine",
    name: "Tatooine",
    region: "Outer Rim",
    system: "Tatoo",
    landscape: "Hot desert, dunes and canyons",
    inhabitants: "Jawas, Tuskens and human settlers",
    places: "Mos Eisley, Mos Espa, Dune Sea",
    description:
      "Settlements on Tatooine grew around moisture farms and spaceports under twin suns. In Mos Eisley, Luke Skywalker and Obi-Wan Kenobi found a pilot to take them offworld.",
    event: "Luke leaves Tatooine aboard the Millennium Falcon.",
    film: "A New Hope",
  },
  {
    id: "hoth",
    name: "Hoth",
    region: "Outer Rim",
    system: "Hoth · sixth planet",
    landscape: "Frozen plains and glaciers",
    inhabitants: "Tauntauns and wampas",
    places: "Echo Base, wampa ice cave",
    description:
      "The sixth planet of the Hoth system is a frozen world with several moons. The Rebels carved out Echo Base in its ice, with an asteroid field nearby.",
    event: "The Rebels evacuate Echo Base as Imperial walkers advance.",
    film: "The Empire Strikes Back",
  },
  {
    id: "endor",
    name: "Endor",
    region: "Outer Rim",
    system: "Endor",
    landscape: "Forests, mountains and grasslands",
    inhabitants: "Ewoks",
    places: "Bright Tree Village, Imperial shield bunker",
    description:
      "The Ewoks’ forest moon orbits the gas giant Endor. The Empire built a bunker on the moon to protect the second Death Star with a shield.",
    event: "Ewoks help the Rebels bring down the Death Star’s shield.",
    film: "Return of the Jedi",
  },
  {
    id: "naboo",
    name: "Naboo",
    region: "Mid Rim",
    system: "Naboo",
    landscape: "Temperate plains, lakes and swamps",
    inhabitants: "Naboo humans and Gungans",
    places: "Theed, Otoh Gunga",
    description:
      "Theed is Naboo’s capital, while the Gungans built Otoh Gunga beneath Lake Paonga. Queen Amidala sought their help when the Trade Federation occupied the planet.",
    event: "The Gungans and Naboo defeat the Trade Federation.",
    film: "The Phantom Menace",
  },
  {
    id: "coruscant",
    name: "Coruscant",
    region: "Core Worlds",
    system: "Coruscant",
    landscape: "Planet-spanning city",
    inhabitants: "Humans and many other species",
    places: "Jedi Temple, Senate Building",
    description:
      "Coruscant’s city spreads across the planet and descends through many levels. The Galactic Senate and the Jedi Temple stood on the same world.",
    event: "Palpatine proclaims the Galactic Empire in the Senate.",
    film: "Revenge of the Sith",
  },
  {
    id: "mustafar",
    name: "Mustafar",
    region: "Outer Rim",
    system: "Mustafar",
    landscape: "Volcanoes, lava fields and rivers",
    inhabitants: "Mustafarians",
    places: "Mining facility, Fortress Vader",
    description:
      "Miners on Mustafar worked amid rivers of lava. Darth Vader later made the volcanic planet the site of his fortress.",
    event: "Obi-Wan Kenobi duels Anakin Skywalker at the mining facility.",
    film: "Revenge of the Sith",
  },
] as const;

export type WorldId = (typeof PLANETS)[number]["id"];
