# The Saga in Order · deployment record

[Original progress log at the baseline revision](https://github.com/markofornoliak/star_wars/blob/5383753c70b428c0ddb8f102714d5a8d5eaa74bd/PROGRESS.md)

### Phase 0 · Audit

- Original public revision `5383753` confirmed against main. Audit findings, the problem reproduction, and first visual review are in `docs/BASELINE.md` and `docs/REVIEWS.md`.
- Open work includes delayed destinations, scroll raster work, dossier breadth, missing chronology, and the next responsive visual review. Delivery proceeds in phases 1–7.

### Phase 1 · Foundation

- Introduced immediate hash navigation, local typography, a static Yavin matte, an interruptible reveal, a persistent transport and eleven original openings.
- Preserved the six existing Worlds render profiles, scoped their worker and scene to the Worlds route, and dispose the WebGL context when it leaves the viewport.
- Twelve Chromium checks passed against the local production build across the three viewports. Browser rules cover opening history, route restoration, reduced motion, overflow and local requests.
- Open work remains the canonical map paths, section-specific compositions and complete chronology-backed records. The Phase 1 art review records interim weaknesses.

### Phase 2 · Galaxy and era filtering

- Phase 1 deployed at `e96d9c9`. Its GitHub Pages workflow succeeded and the public revision matched the commit.
- Added 57 canonical world records to the data module used by the chart. The rail changes the rendered era and plotted systems. The selector provides a native alternative to the SVG points.
- The live chart awaits the richer orbit view and resolved related records in the following phases.

### Phase 3 · Dossiers and search

- Phase 2 deployed at `6d75a0b`. The Pages workflow succeeded and the public revision matched the commit.
- Published a lazy JSON catalogue containing 142 people, 32 factions, 57 worlds, 47 vehicles and 63 Chronicle records. A build check validates schema fields and cross-collection references. Fleet and Chronicle use browsable dossier layouts while their specialist views are built.
- People and Factions filter by era. Keyed directory rows survive typing and selection. Dossiers link people, factions, worlds, craft and events, with source references. Global search reads a compact name index.
- Open work includes individual source verification, additional faction seals, expanded orbital render profiles, fleet schematics and the two-axis Chronicle.

### Phase 4 · Orbital dossiers

- Extended render profiles to all 57 worlds and preserved the original six scene profiles. Added gas, ocean, swamp, salt and rock texture branches, plus seeded variants across the existing classes.
- One orbit view holds a bounded texture cache and updates the portrait when the dossier changes. It disposes workers and graphics resources on exit. The fallback stays available under reduced motion.
- The atlas links selected worlds to their orbital dossiers and back. Uncharted locations and unconfirmed sectors stay explicit.
- The 21-test production build passed three viewports before the final presentation adjustments. Current unresolved work includes graphics verification on physical hardware and comparisons of every class portrait.

### Phase 5 · Fleet

- Phase 4 is live at `210d44b`; the public revision matched the commit.
- Published a fleet deck with 47 records, 12 hand-drawn schematics and a linear length comparison with three zoom extents. Moved manufacturer and dimension above the dossier's links and added keyboard-accessible entry to the chart.
- Recorded the measurement disputes for the X-wing, TIE fighters and Supremacy. The chart uses fore-to-aft length and station diameter. Unconfirmed lengths stay out of the comparison.
- Proportional bar widths, schematics and spec-only dossiers passed the browser checks. Canon source verification remains separate from the presence of a valid numeric field.

### Phase 6 · Chronicle

- Added 66 release and event records, including microseries seasons with unconfirmed galactic dates, and a switch between in-universe and release order. 148 people now include more of the 2026 casts and animated microseries.
- The date axis keeps the same selected dossier. It can be limited to the persistent era or expanded to all eras. Battles and productions cross-link to their people, ships, factions and worlds.
- The three browser profiles passed 30 production checks before final layout adjustments. In-universe anchor uncertainty and differing publication editions are called out with record notes.

### Phase 7 · Hardening

- Phases 5 and 6 were verified at public revisions `bf67d78` and `3e0088c`. The latter Pages workflow finished successfully.
- Added matching mattes for the nine era grades, reconciled first-party links against the official sitemap, and removed the retired scroll-rendering and timed navigation code.
- The current schema validates 154 people, 32 factions, 57 worlds, 47 fleet records and 66 Chronicle entries. The opening system contains 11 original texts. The public review targets desktop, tablet and phone emulation.
- Browser and automated accessibility checks, a warmed 4× CPU trace and a functional SwiftShader WebGL disposal check are documented. Hardware performance, independent validation of every individual canon assertion and the remaining composition weaknesses are open.

### Public verification

- All eight phase commits went to main and their Pages workflows completed successfully. The application build at `76f048f` passed all 36 checks against the public URL, which reported its exact revision.
- Captured 33 views at each of 1440 × 900, 768 × 1024 and 390 × 844. Captures include the primary routes, date and length modes, search, sample portraits, all nine era grades and all eleven reduced-motion openings.
- The warmed 4× public trace passed the response and Event Timing p95 targets and recorded a 76 ms long task. The source audit validates first-party link slugs and records fact-level uncertainty. Per-record independent corroboration and physical device checks remain open.

### Hardening follow-up

- The long-task outlier recurred in a repeated public trace. Kept the newest People and Factions directories in a bounded cache and reduced selection updates to the previous and current rows. The wipe now reuses a compositor layer.

- Revision `f43475f` passed the destination response checks but still produced long tasks in the full public trace. Removed unconditional scroll and focus layout operations from pointer navigation. Keyboard and history navigation still focus the new scene.
