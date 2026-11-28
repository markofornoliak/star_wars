# STAR WARS — Galactic Navigator

**Live experience:** https://markofornoliak.github.io/star_wars/

An unofficial, original procedural 3D fan project built as a continuous galactic navigation experience. Scroll through a shader-based starfield, a spiral system map, procedural worlds, original faction insignia, a personnel archive, a saga timeline and an interactive spacecraft hangar.

## Technology

- Vite + TypeScript with strict checking; Three.js and standalone GLSL shaders
- GSAP / ScrollTrigger and Lenis for scroll choreography
- Self-hosted Manrope and Unbounded via Fontsource
- WebAudio synthesis (opt-in), Canvas2D fallback and adaptive quality
- Playwright end-to-end checks for desktop, mobile and WebGL-disabled Chromium; post-deploy Lighthouse audits
- GitHub Actions deployment to GitHub Pages

## Development

Requires Node.js 20+ and Python 3 with Pillow for the Open Graph image.

```bash
npm install
python -m pip install Pillow
python scripts/generate-og.py
npm run dev
```

Validation commands:

```bash
npm run typecheck
npm run lint
npm run build
npm run test:e2e
```

## Visual review

The Pages workflow captures the preloader and all nine content sections at desktop (1440×900) and mobile (390×844) viewports. The 20 viewport screenshots are uploaded as the GitHub Actions artifact named `section-screenshots` (14-day retention). A separate pixel-readback WebGL smoke-test verifies actual rendered variation; Playwright traces are retained on test failure. A post-deploy job runs Lighthouse 13.6.0 in desktop and mobile modes; full JSON reports and printed scores are available in the `lighthouse-reports` artifact.

## Accessibility and privacy

Content and navigation remain in the DOM without WebGL. Use `?lite` to force the static Canvas2D experience, `?debug` to display renderer diagnostics, or enable the operating system's reduced-motion preference for the static experience. Rendering quality can be set to Auto, High or Low. Audio is off until explicitly enabled.

The running site makes no third-party network requests, uses no analytics or cookies, and stores only optional visual preferences in guarded localStorage calls.

## Credits and legal

All 3D forms, shader effects, icons, UI and writing are generated or authored specifically for this project. No film frames, posters, official logos, actor portraits, film/game audio or unlicensed third-party models are included. See [CREDITS.md](CREDITS.md).

Unofficial fan project. Star Wars and all related names and characters are trademarks of Lucasfilm Ltd. / Disney. This site is not affiliated with or endorsed by them.
