# Full-site review 01
Revision 5d43339, workflow 47108265328, artifact 15720542896. Actual full-mode desktop and mobile captures of all new sections, including selected systems, dossiers, timeline and ship changes, were inspected. The first new sections are not accepted yet.

| Section | Five observed deficiencies | Full 02 corrections |
|---|---|---|
| Galaxy | Square marker blocks dominate the map; route lines too dim; right desktop list extends below the frame; long caption repeats schematic language; mobile selection list starts below the record. | Smaller circular visible marks inside 44px targets, stronger route lines, compact rows, shorter caption, mobile list first. |
| Factions | Blade grips look like thin generic sticks; the blade frame is oversized; missing instrument label; faction names are small relative to space; mobile first frame shows only one faction. | Detailed grips and emitters, compact blade bay, restrained test label, stronger faction heading, lower mobile bay height. |
| Personnel | All portraits identical; mobile search too narrow; first capture clips the section heading; dossier names too small in desktop hierarchy; rows use too much vertical padding. | Eight distinct original silhouettes, full-width mobile search, capture complete tab from section anchor, strengthen names, compact rows. |
| Timeline | Excessive blank card height; active state relies heavily on year color; mobile chopped next-card letters; verbose metadata pushes arrows down; navigation hint too far below record. | Reduce card height, active dark background and top rule, full-width mobile entries, shorten metadata, move hint closer. |
| Fleet and finale | Blueprint lines too faint; X-wing body lacks inner detail; Falcon panelwork too simple; hotspots not clickable on artwork; footer legal text tiny and boundary unclear. | Stronger outer stroke and dimensions, detailed panels and engines, clickable schematic markers and subtle motion-sensitive parallax, larger legal copy, distinct footer composition. |

Full 01 visual test passed 2/2; the wider suite failed both viewport geometry tests on closed Credits content being laid out by the browser inside the collapsed details element. Explicitly hiding collapsed credits copy prevents the overlap rather than weakening the assertion. Personnel is now included in the full geometric/contrast loop, not just axe.
