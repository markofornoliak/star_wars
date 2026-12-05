# Era swipe — baseline diagnostic (blocked)

Baseline: `f6d76e9735659f5c5e2a5cab2cf40886c34e36a1`.
GitHub Actions run 47362668625, Pages artifact 15855247143: downloaded and verified embedded site-revision.

## Browser evidence

Real Chromium 144.0.7559.96 via Playwright was launched at 390 × 844 and 1440 × 900. Both navigations to the public Pages URL failed with net::ERR_BLOCKED_BY_ADMINISTRATOR. Serving the exact downloaded build on loopback and opening its local HTML were also blocked by browser policy. The screenshots captured at both dimensions show the browser's blocking page, not the application. No gesture or navigation result is claimed as browser-verified.

## Source-level findings (not runtime observations)

- `src/main.ts`: the range input and era shortcut buttons update eraIndex; no swipe listener for the rail or era header. Native range input supplies thumb drag and arrow keys.
- `src/main.ts` and `src/archive/catalog.ts`: eraIndex survives section changes; route.id is replaced by the destination hash. There is no shared date state.
- `src/archive/chronicle.ts`: selected event is local to the mounted Chronicle; a bare route falls back to Battle of Yavin or first in-era event.
- `src/archive/records.ts`, `map.ts`, `orbit.ts`, `fleet.ts`: explicit IDs or default records are used, not date-proximity selection. Existing direct deep links can intentionally select records outside the active era.
- Existing renderers have explicit no-record messages; empty era runtime coverage remains unverified.

## Acceptance gates

All interactive baseline checks (touch swipe, drag, arrows, era persistence, date persistence, missing-date behavior), requested before/after screenshots, implementation, added checks, 37-check regression suite, entry gzip budget, long-task trace and p95 ≤ 15 ms are deferred until the baseline can be exercised in Chromium. No production code, runtime dependencies, canon JSON or deployment changes are included here.

Existing tests worth preserving: `the era rail changes the star chart and keeps a deep link` and `Chronicle can switch galactic and release order and restore an event`. The latter intentionally supports All eras and an explicit out-of-era deep link; future date-derived fallback must be distinguished from explicit record navigation.

Proposed new checks (not implemented or run): `mobile rail swipe changes era`, `era and Chronicle date persist across sections`, `missing date shows closest in-era record`. Do not merge this diagnostic-only draft as the feature.
