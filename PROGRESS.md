# STAR WARS — cinematic reset

Status: INCOMPLETE. Cycle 1 implementation; not visually accepted.

Backup: branch redesign-v1-backup points to 9ccf53813491e56d54b73128338b89d28b18b24d. The connector cannot create tags directly; the Pages workflow creates the requested tag before building. The historical background uses WebGL and conflicts with the explicit removal requirement; a quiet monochrome Canvas 2D field is the fallback.

Implemented: typography-first layout, automatic blue line and crawl, one font/two weights, removal of 3D and placeholder artwork, canonical characters and concrete copy, functional selectors, timeline and fleet details. All visible site text is English.

Open defects / gates:
- Confirm compilation, lint, browser regressions and actual deployment.
- Capture and personally inspect all sections on desktop, tablet and mobile from public URL. No visual defects can be marked closed before review.
- Repeat at least three actual screenshot/critique/revision cycles.
- Verify contrast >= 7:1, no overlap, overflow, console errors or external requests; verify Skip, reduced motion and keyboard operation.
- Verify backup tag exists. Font currently bundled from Fontsource; archive actual font files in repository if required.

Cycle 1 CI 47213985503: backup tag job passed; TypeScript found an implicit `this` in the test's canvas instrumentation. Corrected its type annotation; deployment and visual checks did not run on this failed revision. The previously deployed site remains unchanged.
