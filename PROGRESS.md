# Star Wars redesign

## Stage A · frame, opening crawl and stars

- Preserved the existing backup tag on `9ccf538`, the last revision before the reset began.
- Rebuilt the opening and hero with Libre Franklin, a sparse Canvas 2D sky based on the old near-black field, light scroll parallax, a film wipe and a single hyperspace jump.
- Removed superseded screenshots, reports, credit duplicates and image/report generators. The backup retains them.
- Stage B: refine Galaxy and Worlds. Stage C: refine Factions, Characters and Timeline. Stage D: refine Fleet and Finale.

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

## Visual review · cycle 0

Open:

- Verify Stage D on GitHub Pages.
- Inspect every frame on the three requested viewport sizes across at least three live cycles.
