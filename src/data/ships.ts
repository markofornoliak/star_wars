export const SHIPS = [
  {
    id: "x-wing",
    name: "X-Wing",
    role: "Rebel starfighter",
    description:
      "Luke Skywalker flew his X-wing with R2-D2 in the attack on the first Death Star.",
    details: {
      drive: "The X-wing has four sublight engines.",
      frame: "The wings open into an X for combat.",
      cockpit:
        "The astromech rides behind the pilot to assist with navigation and repairs.",
    },
  },
  {
    id: "falcon",
    name: "Millennium Falcon",
    role: "Modified light freighter",
    description:
      "Han Solo and Chewbacca flew the Falcon out of the first Death Star with Leia and Luke aboard.",
    details: {
      drive: "The crew upgraded the freighter’s hyperdrive.",
      frame:
        "The Falcon is a YT-1300 freighter with a cockpit set off to starboard.",
      cockpit:
        "Lando Calrissian and Nien Nunb flew the Falcon against the second Death Star.",
    },
  },
  {
    id: "tie-fighter",
    name: "TIE Fighter",
    role: "Imperial starfighter",
    description:
      "The Empire carried TIE fighters aboard Star Destroyers and both Death Stars.",
    details: {
      drive: "TIE stands for twin ion engine.",
      frame: "Two solar panels flank the round cockpit.",
      cockpit: "A standard Imperial TIE fighter carries a single pilot.",
    },
  },
  {
    id: "star-destroyer",
    name: "Star Destroyer",
    role: "Imperial capital ship",
    description:
      "The Devastator, Vader’s Star Destroyer, captured Leia’s Tantive IV above Tatooine.",
    details: {
      drive: "Three main sublight engines propel the Imperial-class ship.",
      frame: "The wedge-shaped hull carries TIE fighters and boarding craft.",
      cockpit: "The command bridge sits high above the main hull.",
    },
  },
] as const;
