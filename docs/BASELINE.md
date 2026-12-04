# Baseline audit

The original public site reported `5383753c70b428c0ddb8f102714d5a8d5eaa74bd` in its revision metadata, matching the original checked-out main. The audit describes that exact commit.

| Item           | Observed                                                                                                                                                                           |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Source size    | 3,920 lines of checked-in application TS, CSS and HTML. Including tracked TS configs and tests gives 4,640 lines.                                                                  |
| Content        | 12 people, 5 factions, 6 portraits, 8 plotted systems, 4 fleet records and 16 release-sorted Chronicle entries.                                                                    |
| Navigation     | Normal-motion anchor handlers wait 235ms before changing the hash, focus or scroll position. A 480ms wipe begins separately.                                                       |
| Sky            | The scroll listener queues a fullscreen Canvas 2D redraw.                                                                                                                          |
| People search  | The handler calls `replaceChildren()` then creates a button and listener for every matching record on each input event.                                                            |
| Intro          | One crawl in an HTML dialog. Normal motion schedules close at 35.2 seconds. Reduced motion leaves the static dialog open for dismissal.                                            |
| Prior sign-off | PROGRESS.md logs an open defects count of 0. README links older screenshots, including the flat planet design. The current live commit already includes the later Worlds renderer. |
| Prior tests    | Pixel contrast and software raster cadence describe machine observations. The tests do not audit canon completeness, interaction latency or visual direction.                      |

## Browser measurements

Chromium headless shell 158 on Linux, 1440 × 900, 4× CDP CPU slowdown, local production build of the exact public revision, Playwright tracing enabled. Measurements are instrumented foreground runs on a shared executor. Software GL may inflate times while Worlds is visible. Event Timing durations are browser-quantized and the observer omits entries shorter than 16ms. The navigation probe watches the destination hash and confirms it in the first eligible animation callback.

| Interaction                     |     Samples | Median |   p95 | Maximum |
| ------------------------------- | ----------: | -----: | ----: | ------: |
| Nav destination                 |          16 |  257ms | 589ms |   589ms |
| People tab switch               |           8 |   15ms |  36ms |    36ms |
| Entity select                   |          16 |   11ms |  19ms |    19ms |
| Search typing                   |          40 |   11ms |  24ms |    40ms |
| Era scrub                       | Unavailable |      — |     — |       — |
| Event Timing interaction groups |          89 |   40ms | 104ms |   584ms |
| Long tasks during capture       |          12 |  129ms | 549ms |   549ms |

Vite reported 8.20 kB gzip for the entry asset. The 235ms dispatch delay can miss Event Timing because the browser paints the wipe before the delayed destination. The after run must retain a separate destination probe.
