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

## Before and after

Both runs use Playwright traces, Chromium headless shell 158 on Linux at 1440 × 900 and 4× CDP CPU slowdown. The initial benchmark used the original public revision served locally. The after benchmark used a local hardening build with the same interaction paths exercised on the Pages site. An animation-frame probe observed changed destination or visible result content separately from Event Timing. The new tab equivalent is the People/Factions chapter switch. The new era drag used real pointer movements over the range. Entry size is Vite's gzip estimate. Values show observed samples from the specified scripts and executor, and real-device field INP will vary.

| Probe                          | Before median / p95 | After median / p95 | After maximum |
| ------------------------------ | ------------------: | -----------------: | ------------: |
| Nav destination                |        257 / 589 ms |         14 / 21 ms |         22 ms |
| People and factions switch     |          15 / 36 ms |         14 / 18 ms |         21 ms |
| Entity select                  |          11 / 19 ms |         17 / 28 ms |         30 ms |
| Search input                   |          11 / 24 ms |          9 / 15 ms |         17 ms |
| Era drag                       |         Unavailable |          4 / 11 ms |         13 ms |
| Event Timing groups            |         40 / 104 ms |         32 / 48 ms |         72 ms |
| Long tasks in measured run     |         12 detected |      None detected |             — |
| Entrypoint JavaScript, gzipped |             8.20 kB |            8.15 kB |             — |

The after run recorded 24 samples per custom probe and 120 Event Timing interaction groups. An earlier hardening run recorded a 61 ms task overlapping a navigation probe. The latest run did not reproduce it. These samples cover warmed interactions. They do not measure uncached network fetch, motion cadence on phones or rendering performance on a physical GPU. Intro timing is tested independently from the trusted input timestamp to the hidden state mutation.

SwiftShader WebGL 2 rendered Hoth in a separate functional check. Leaving Worlds triggered the context-loss event with the orbit DOM removed. The software renderer's frame rate is excluded from the performance report.

## Public Pages check

The public site served revision `76f048fb7fe61e1764c4eb15b5ae0df10c8c7d22`. Its GitHub Actions live-review job passed all 36 checks. The independent Chromium measurement used public Pages responses relayed through the executor and the same 4× CPU slowdown, viewport, warmed interaction probes and Playwright screenshot tracing as the local after run.

| Probe                      | Public median | Public p95 | Public maximum |
| -------------------------- | ------------: | ---------: | -------------: |
| Nav destination            |         12 ms |      22 ms |          37 ms |
| People and factions switch |         13 ms |      20 ms |          33 ms |
| Entity select              |         16 ms |      26 ms |          33 ms |
| Search input               |          8 ms |      16 ms |          18 ms |
| Era drag                   |          6 ms |      15 ms |          21 ms |
| Event Timing groups        |         40 ms |      56 ms |         120 ms |

The public run recorded one 76 ms long task during a People/Factions switch. The click handler itself used approximately 6 ms in Event Timing. The observed task began after click event dispatch. Long Tasks attribution did not identify a specific script or renderer operation. The 50 ms ceiling remains an open gate where an outlier is reproducible.

An identical repeat on the first public hardening build measured a 55 ms p95 and 129 ms maximum for the People/Factions switch. One 124 ms task overlapped that interaction, and Event Timing showed that most of the delay accrued before the click handler began. A follow-up hardening pass keeps the most recent directory DOM per collection and era, updates only the selected directory rows and places the shutter on a compositor layer. The republished revision is benchmarked separately.

The cache and compositor follow-up at `f43475f` kept all destination probes below 100 ms in the public run. Event Timing p95 was 128 ms, while several long tasks remained. Keyboard focus transfer is subsequently limited to keyboard activation and history traversal. Pointer navigation moves the viewport before replacing its DOM when it has scrolled, eliminating unnecessary focus and scroll layout work.
