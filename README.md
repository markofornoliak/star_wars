# Star Wars / The Saga in Order

An unofficial English-language Star Wars archive. The age rail changes the colour grade and historical scope of the galaxy map, people, factions, worlds and fleet. Follow cross-links into dossiers or switch between galactic and release order in Chronicle.

[Visit the public site](https://markofornoliak.github.io/star_wars/) · [Pages builds and captured frames](https://github.com/markofornoliak/star_wars/actions)

## Development

Run `npm ci`, then `npm run dev`. Run `npm run build` for catalogue validation, TypeScript checking and a production bundle. Run `npx playwright install chromium` and `npm run test:e2e` to check the production build at the three requested viewports. Production uses static files and hash routes under GitHub Pages.

The local SVG art and orbital terrains were created for this fan site. The bundled fonts are Libre Franklin and Source Sans 3, distributed under the SIL Open Font License.

- [Design and era grades](docs/DESIGN.md)
- [Canon sources and date conventions](docs/SOURCES.md)
- [Baseline and measurements](docs/BASELINE.md)
- [Visual review](docs/REVIEWS.md)
- [Deployment record](PROGRESS.md)
