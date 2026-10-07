# Geominator changelog

Newest changes first. This history begins with the workspace publication. The website’s “What’s new” dialog uses the same release entries and tracks read updates separately on each device.

## 1.2 — 2026-10-07: Find your next island

- New By category tracker: Islands (40 countries and states with no international land border) and Landlocked (45 with no open-sea coastline).
- Select a category to limit Tab and Random country. Combine it with a continent, click it again to clear it, or choose All categories. Progress carries across filters.
- Category counts include guessed and uncovered countries, just like the continent tracker. Completed or empty filters never pick outside your selection.
- New update history highlights releases you have not checked on this device. Opening What’s new marks the current releases as read.

Developer notes:

- dist/categories.js contains the reviewed category membership and source references; dist/app.js applies the continent/category intersection and maintains both trackers.
- dist/updates.js is the release-history source. Run node scripts/write-changelog.cjs after changing it to refresh CHANGELOG.md.
- scripts/check-play.cjs covers category selection, empty intersections, completion, unguessing, counts, and unread-update persistence.

## 1.1 — 2026-10-07: A calmer success animation

- Unguess this country now uses explicit site styling, preventing the browser’s native accent-color flash after a correct answer.
- The green success animation and existing game behavior are retained.

Developer notes:

- The fix removes native button appearance in dist/style.css and refreshes the stylesheet cache version.

## 1.0 — 2026-10-07: Geominator joins the workspace

- Published the existing 200-country map challenge in the shared workspace and added Joe TheDoe as an editor.
- This copy retains the existing game: continent filters, unlimited guesses, uncover and unguess, elapsed time, and saved progress.

Developer notes:

- Use geominator-workspace for current work. The separate geominator-site folder belongs to the original personal publication. Earlier personal-site changes are documented in README.md rather than reconstructed here.
