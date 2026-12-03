export const CHARACTERS = [
  {
    id: "luke",
    name: "Luke Skywalker",
    faction: "jedi",
    role: "Jedi Knight",
    bio: "Raised on Tatooine, Luke destroyed the first Death Star at the Battle of Yavin and later confronted Darth Vader.",
  },
  {
    id: "leia",
    name: "Leia Organa",
    faction: "rebel",
    role: "Rebel leader",
    bio: "Princess Leia secured the Death Star plans and helped lead the Rebel Alliance against the Empire.",
  },
  {
    id: "han",
    name: "Han Solo",
    faction: "rebel",
    role: "Smuggler and pilot",
    bio: "Han piloted the Millennium Falcon and helped rescue Leia from the Death Star alongside Luke.",
  },
  {
    id: "vader",
    name: "Darth Vader",
    faction: "sith",
    role: "Sith Lord",
    bio: "Formerly Anakin Skywalker, Vader served Emperor Palpatine before saving Luke aboard the second Death Star.",
  },
  {
    id: "obiwan",
    name: "Obi-Wan Kenobi",
    faction: "jedi",
    role: "Jedi Master",
    bio: "Obi-Wan trained Anakin Skywalker and later guided Luke from Tatooine toward the Jedi path.",
  },
  {
    id: "yoda",
    name: "Yoda",
    faction: "jedi",
    role: "Jedi Master",
    bio: "After Order 66, Yoda went into exile on Dagobah, where he trained Luke Skywalker.",
  },
  {
    id: "palpatine",
    name: "Emperor Palpatine",
    faction: "sith",
    role: "Galactic Emperor",
    bio: "As Darth Sidious, Palpatine manipulated the Clone Wars and transformed the Republic into the Galactic Empire.",
  },
  {
    id: "tarkin",
    name: "Grand Moff Tarkin",
    faction: "empire",
    role: "Imperial commander",
    bio: "Tarkin commanded the first Death Star and ordered the destruction of Alderaan.",
  },
  {
    id: "lando",
    name: "Lando Calrissian",
    faction: "rebel",
    role: "Rebel general",
    bio: "Lando administered Cloud City and flew the Millennium Falcon during the Battle of Endor.",
  },
  {
    id: "boba",
    name: "Boba Fett",
    faction: "independent",
    role: "Bounty hunter",
    bio: "Boba Fett tracked the Millennium Falcon to Cloud City and delivered Han Solo to Jabba the Hutt.",
  },
  {
    id: "din",
    name: "Din Djarin",
    faction: "clans",
    role: "Mandalorian bounty hunter",
    bio: "Raised as a Mandalorian foundling, Din Djarin abandoned a bounty to protect Grogu from an Imperial remnant.",
  },
  {
    id: "bo-katan",
    name: "Bo-Katan Kryze",
    faction: "clans",
    role: "Leader of Clan Kryze",
    bio: "Bo-Katan led Mandalorians in their return to Mandalore after the Imperial Great Purge.",
  },
] as const;

export const FACTIONS = [
  {
    id: "rebel",
    name: "Rebel Alliance",
    description:
      "Mon Mothma led the alliance against the Empire. The Rebels used the plans carried by Leia Organa to destroy the first Death Star at Yavin.",
  },
  {
    id: "empire",
    name: "Galactic Empire",
    description:
      "Palpatine turned the Republic into an Empire. Grand Moff Tarkin used its first Death Star to destroy Alderaan.",
  },
  {
    id: "jedi",
    name: "Jedi Order",
    description:
      "Obi-Wan Kenobi and Yoda survived Order 66. Both later trained Luke Skywalker in the ways of the Force.",
  },
  {
    id: "sith",
    name: "Sith Order",
    description:
      "Darth Sidious engineered the fall of the Jedi and took Anakin Skywalker as his apprentice, Darth Vader.",
  },
  {
    id: "clans",
    name: "Mandalorians",
    description:
      "Mandalorians are divided into clans. After the fall of the Empire, Bo-Katan Kryze united rival groups to reclaim Mandalore.",
  },
] as const;
