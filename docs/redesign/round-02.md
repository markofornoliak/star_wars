# Round 02 — inspected evidence and correction
Revision 2d34d00, workflow 47104924244, artifact 15716668371. All eight captures for each viewport reviewed. The desktop composition is improved; the mobile experience remains incomplete.

| Section | Five observed defects | Round 03 change |
| --- | --- | --- |
| Intro | Opening footer rule is shorter than its visual grid; title remains narrow on mobile; title and crawl sit on entirely empty background; crawl heading is too large relative to body; the single title sample does not establish recession. | Full-width footer, real width-axis typography, reveal actual starfield behind title/crawl, refine heading proportion, capture early and late title positions. |
| Hero | Settings compete with main title in mobile header; left scrim is still visible as a hard rectangle in mobile; CTA could have more room; right cross remains isolated from coordinate labels; large blank space precedes mobile headline. | Collapse settings, limit dark scrim to text itself, increase button width, attach coordinate register to a line, place the mobile content intentionally below header. |
| Worlds | Mobile selector is below initial visible frame; duplicated top padding delays the title; desktop desert now looks too smooth; selected row is only marginally different from other rows; hovered row can look like selected. | Reorder selector before record on mobile, compact mobile section header, layer elongated terrain with fine detail, improve selected-row fill, retain a distinct selection border. |

The full first-round regression completed 15 passed / 1 failed. Failure was the explicit test's own synchronous readPixels driver performance warning; no visual or contrast assertion failed. Round 03 filters only that known warning in the pixel-readback test while retaining all assertions and other console diagnostics.
