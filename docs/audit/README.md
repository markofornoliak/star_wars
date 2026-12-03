# Stage 0 — Baseline visual audit (incomplete)

Baseline source: 65e3917d4faa508d82241e73c560ceea2298315b. No design changes are made in this stage. The first-frame marker is exposed in normal WebGL mode solely for screenshot readiness.

## Evidence status
Source inspection completed. No full-mode screenshots have yet been generated or reviewed in this session: direct GitHub Pages and npm DNS resolution failed in the local execution environment. Existing screenshot evidence was captured with ?lite and is not acceptable. The existing ?test renderer also skips galaxy, planets and hangar and forces low quality. Do not treat this report or a green CI as visual acceptance.

## Source findings

| Severity | Scope | Source evidence | Visual verification needed |
| --- | --- | --- | --- |
| Critical | All headings | main.css:54: transparent fill and 1px translucent stroke | Inspect filled/stroked heading contrast over the live canvas |
| Critical | All sections | main.css:22–24,47–48: canvas and global scrim both z0, sections z1, no per-section scrim; global gradients become transparent | Inspect background under text on both viewports |
| Critical | Renderer | experience.ts:94,163–165: exposure 1.15, bloom strength 0.7 scaled, radius 0.55 and threshold 0.18 | Inspect highlights and canvas/text separation |
| High | Hero | main.css:59–60,220: absolute coordinates outside shell and absolute side note | Check clipping/overlap at desktop and mobile |
| High | Transmission | main.css:63: mostly translucent panel and static rotateX(5deg); replay only scrolls | Check contrast and lack of cinematic sequence |
| High | Galaxy | main.css:75–88: tiny labels and transparent buttons on global canvas | Check label contrast and geometry |
| High | Worlds | main.css:89–106: six simultaneous CSS planet cards; text and decorative planets share card | Check visual hierarchy and collisions |
| High | Factions | main.css:108–121: CSS blades share global accent; 8–10px captions | Check label/handle spacing and section hierarchy |
| High | Characters | main.css:129–135: both ::before and .character-silhouette generate artwork; small text | Check card density, clipping, search/dialog |
| High | Archive | main.ts:303–335: x distance computed from window width with hard-coded offsets; pin true with implicit pinSpacing; load callback uses optional window.ScrollTrigger and not document.fonts.ready | Check spacer geometry, actual scroll range, and font refresh. Missing explicit pinSpacing is NOT proof it is disabled |
| High | Hangar | main.css:159–190: duplicate ship-display/copy rules and absolute hotspots | Check interaction and overlapping labels |
| High | Finale | main.css:191–197: 90svh section, large outline heading and small legal text | Check footer visibility and contrast |
| High | Mobile | main.css:201–245: nav hidden, section min-height auto; HUD stays fixed | Check reachable navigation, viewport overflow and all section content |
| High | QA | tests/site.spec.ts: full UI tests and historical screenshots run in lite; full WebGL smoke test uses ?test | Run actual WebGL with SwiftShader and review screenshots |

Exact overlap locations, measured contrast, post-font layout, renderer luminance and visual quality remain unverified. These are source-confirmed implementation findings and hypotheses, not observed screenshot defects.

## Capture procedure

Run the existing build and Playwright projects using Chromium/SwiftShader. The new capture test uses the normal URL (no lite or test), requires actual WebGL2 and SwiftShader, waits for local fonts and first composer render, and records the preloader plus all nine sections at 1440x900 and 390x844. Long sections and the timeline pin spacer are sampled every 75% of a viewport. Output: docs/audit/{desktop,mobile}, including renderer metadata, viewport screenshots, geometry and page errors. A copy is placed in docs/screens/audit for the existing section-screenshots artifact upload. These generated PNGs are not yet tracked in Git.

## Gate

Stage 0 remains OPEN until full-mode captures are retrieved, reviewed, and committed, and the corresponding CI run is verified green. Do not begin Stage 1 before this gate. Geometry is diagnostic only; Stage 1 must add explicit overlap, contrast (including pixel-backed checks where axe cannot resolve canvas backgrounds), and overflow assertions.
