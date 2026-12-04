# Star Wars redesign

## Stage A · frame, opening crawl and stars

- Preserved the existing backup tag on `9ccf538`, the last revision before the reset began.
- Rebuilt the opening and hero with Libre Franklin, a sparse Canvas 2D sky based on the old near-black field, light scroll parallax, a film wipe and a single hyperspace jump.
- Removed superseded screenshots, reports, credit duplicates and image/report generators. The backup retains them.

## Stage B · Galaxy and Worlds

- Replaced invented routes with a sparse, labelled SVG map and eight selectable canonical places.
- Built the Worlds frame around a single flat color marker and concrete location details. All six selections work.
- Stage A deployed and verified at the public URL on revision `e3ef788`.

## Stage C · Factions, Characters and Timeline

- Built separate faction and character views with keyboard-operable tabs, affiliation filters and name search. Added Din Djarin and Bo-Katan Kryze to cover the Mandalorians.
- Separated the year from the film or series title in the chronological frame. Kept the release selector and keyboard controls.
- Stage B deployed and verified at the public URL on revision `af56055`.

## Stage D · Fleet and Finale

- Replaced inherited ship identifiers with the names they represent. Added a title-led Fleet frame with two facts at a time and kept the selectable detail topics.
- Closed the page on Endor and retained the legal notice and return link.
- The hero link triggers the one-time Canvas 2D jump. Wipes preserve hash history and move keyboard focus to the selected scene.
- Stage C deployed and verified at the public URL on revision `913a71d`.

## Stage E · visual review · cycle 3 complete

### Cycle 1 · public revision `970ca28`

Captured and reviewed 33 screenshots at 1440 × 900, 768 × 1024 and 390 × 844. Confirmed the corresponding production revision, no console errors, no external requests and no horizontal overflow in these captures.

- Intro: the late crawl shrank quickly, with thin letterforms on the smaller screen.
- Hero: the action sat at the far edge of the desktop frame, disconnected from Leia’s setup.
- Galaxy: the map labels read too small on tablet and mobile.
- Worlds: the flat sand marker and Tatooine copy form a single frame on all three sizes.
- Factions: the default Rebel Alliance panel fits. The shared title and tabs consumed too much space on mobile.
- Characters: the bottom six names fell below the mobile frame. Compact the heading, tabs and name list.
- Timeline: the release year lacked the typographic weight to anchor its frame.
- Fleet and Finale: the ship copy and Endor closing fit the frame and have no placeholder artwork or decorative panels.

### Cycle 2 · public revision `47ddbd6`

Captured and reviewed another 33 public screenshots at the same three sizes. The mobile name list fits, with 41 pixels below the last name in the default view. The hero action reads with its caption, the map labels remain distinct and the release year anchors Timeline.

- Intro: the late crawl still compresses comparatively early on mobile. Widen it and soften the perspective at this size.
- Section captions: secondary headings retained mixed case across Worlds, People, Timeline and Fleet. Set display headings in uppercase with tracking and tune their sizes for the longer names.
- Galaxy, Factions and Characters remain distinguishable without repeating card layouts. Fleet and Finale retain one narrative subject per frame.
- The visual regression now measures the brightest rendered sky against the main text, verifies the deployed revision, and detects content outside the frame as well as collisions.

### Cycle 3 · public revision `6ca0174`

Captured and reviewed all 33 public frames at the three requested sizes. The mobile opening crawl remains legible deeper into its movement. The tracked uppercase headings fit and leave clear space around the body text. The mobile Characters frame has space below the last name. The background stays subdued, with only the selected faction rule and world markers carrying localized color.

Each frame has a distinct subject tied to the films or series: Leia’s opening, the named systems, Tatooine under two suns, the Rebel Alliance and its people, the 1977 release, Luke’s X-wing, and the closing at Endor. Checked text boundaries, horizontal overflow, overlap, contrast, keyboard navigation, Skip, reduced motion and requests.

## Stage F · evidence

The final desktop and mobile images come from cycle 3. The Pages workflow verifies its own revision at the public address and captures all three viewports after deployment.

## Open defects

0

## Worlds redesign

### Cycle 1 · procedural 2D and canon review

- Replaced the flat marker with a separate visual stage. Cross-checked the six records and documented their sources in `docs/canon-worlds.md`.
- Reviewed the six fallback scenes side by side. The first Mustafar frame failed the lava color check, and Tatooine’s dune bands were too regular.
- Widened the lava channels and varied the dune fields. All six fallback scenes now pass the color checks at the three requested sizes.

### Cycle 2 · responsive layouts and renderer

- Public revision `25aa320` passed the Pages build and live review. Its `site-revision` matched the commit. The viewport checks covered 1440 × 900, 768 × 1024 and 390 × 844.
- Confirmed mobile swipe and the keyboard tab order. Measured 40.2–52.7 fps on desktop and 36.1–60.0 fps in mobile emulation with software WebGL. The desktop result was below the target.

### Cycle 3 · shader and composition review

- Reduced texture reads in the shader. Improved the join between the planetary disk and its atmosphere. Added larger avenues to the Coruscant texture so that the amber grid reads from orbit.
- Rechecked the mobile frames. Rendering held 57.4–60.0 fps with device pixel ratio 2. Some desktop runs still missed the target.

### Cycle 4 · steady-frame rendering

- Cached the stationary backdrop and limited shader work to the projected disk and its atmosphere between transitions. The desktop preview measured 60.0 fps for every world, with the full-resolution first three frames and adaptive scaling on the heavier scenes.
- The fitted contact sheets retain distinct palettes and silhouettes. The WebGL view adds moving surface detail, cloud drift and sharper lighting at the terminator.

### Cycle 5 · sustained performance

- Pinned public revision `17f17af` and captured all 36 combinations of world, viewport and renderer. All disk color checks passed. Verified 2D recovery after WebGL context loss and simulated slow frames, plus a static frame with reduced motion.
- A longer software WebGL run revealed desktop dips on Coruscant and Mustafar at full resolution. Packed the cloud and relief channels into an RG8 texture, bounded the initial raster area and made repeated delays above 20 ms reduce the resolution sooner.
- Repeated the longer desktop run after these changes. All six worlds sustained 60.0 fps over 180 rendered frames apiece. The benchmark also verified that drawing pauses offscreen and in a hidden tab.

### Open Worlds defects

0

## Saga in Order rebuild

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
