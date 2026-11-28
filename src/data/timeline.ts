export interface TimelineRecord {
  id: string;
  category: 'SKYWALKER SAGA' | 'SELECTED SERIES';
  year: number;
  title: string;
  description: string;
  episode?: string;
}

export const TIMELINE: TimelineRecord[] = [
  { id: 'episode-1', category: 'SKYWALKER SAGA', episode: 'EPISODE I', year: 1999, title: 'The Phantom Menace', description: 'A new generation steps into a galaxy shaped by old tensions.' },
  { id: 'episode-2', category: 'SKYWALKER SAGA', episode: 'EPISODE II', year: 2002, title: 'Attack of the Clones', description: 'A growing crisis pushes the Republic toward conflict.' },
  { id: 'episode-3', category: 'SKYWALKER SAGA', episode: 'EPISODE III', year: 2005, title: 'Revenge of the Sith', description: 'The Republic transforms as an era of peace comes apart.' },
  { id: 'episode-4', category: 'SKYWALKER SAGA', episode: 'EPISODE IV', year: 1977, title: 'A New Hope', description: 'A daring message gives a scattered resistance new purpose.' },
  { id: 'episode-5', category: 'SKYWALKER SAGA', episode: 'EPISODE V', year: 1980, title: 'The Empire Strikes Back', description: 'The conflict reaches beyond the safety of familiar worlds.' },
  { id: 'episode-6', category: 'SKYWALKER SAGA', episode: 'EPISODE VI', year: 1983, title: 'Return of the Jedi', description: 'The struggle for the future reaches a decisive turning point.' },
  { id: 'episode-7', category: 'SKYWALKER SAGA', episode: 'EPISODE VII', year: 2015, title: 'The Force Awakens', description: 'A new generation finds itself drawn into an old conflict.' },
  { id: 'episode-8', category: 'SKYWALKER SAGA', episode: 'EPISODE VIII', year: 2017, title: 'The Last Jedi', description: 'Legacy, failure and hope collide across the stars.' },
  { id: 'episode-9', category: 'SKYWALKER SAGA', episode: 'EPISODE IX', year: 2019, title: 'The Rise of Skywalker', description: 'The saga of generations moves toward its final reckoning.' },
  { id: 'series-clone-wars', category: 'SELECTED SERIES', year: 2008, title: 'The Clone Wars', description: 'Stories from the conflict that reshaped the Republic.' },
  { id: 'series-rebels', category: 'SELECTED SERIES', year: 2014, title: 'Rebels', description: 'A small crew carries resistance into an age of control.' },
  { id: 'series-mandalorian', category: 'SELECTED SERIES', year: 2019, title: 'The Mandalorian', description: 'A solitary path crosses the edges of a changing galaxy.' },
  { id: 'series-bad-batch', category: 'SELECTED SERIES', year: 2021, title: 'The Bad Batch', description: 'An unusual squad searches for its place after the war.' },
  { id: 'series-andor', category: 'SELECTED SERIES', year: 2022, title: 'Andor', description: 'A quiet network of choices grows into open defiance.' },
  { id: 'series-ahsoka', category: 'SELECTED SERIES', year: 2023, title: 'Ahsoka', description: 'An independent search follows the traces of a larger mystery.' },
  { id: 'series-maul', category: 'SELECTED SERIES', year: 2026, title: 'Maul — Shadow Lord', description: 'A new chapter explores power and survival in a changing underworld.' },
];
