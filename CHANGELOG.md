# Geominator changelog

Newest changes first. This history begins with the workspace publication. The website’s “What’s new” dialog uses the same release entries and tracks read updates separately on each device.

## 2.0 — 2026-10-08: Countries, capitals and connections

- Choose Countries or Capitals, then pick a game. Continent and category filters are shared by all games in a mode; each mode remembers its own filters.
- New Bordering countries game: name every land neighbour of a randomly selected country. Easy checks each entry immediately; Hard checks the complete list on submission.
- Earn one point per distinct correct neighbour. The cumulative score maximum grows with submitted rounds and stays hidden during open rounds. Review green correct answers, red incorrect answers, the complete list and a close-up map after submitting.
- New Name capitals game: choose a country or capital pin on the map, use the country picker or play randomly. English spellings, common alternatives and unaccented names are accepted.
- Country map progress is retained. Capital progress and separate Easy and Hard border sessions are saved on this device.

Developer notes:

- dist/game-core.js implements duplicate-safe border scoring and capital completion. dist/modes.js owns mode navigation, per-mode filters, game UI, map pins and geominator-games-v1 persistence.
- dist/mode-data.json contains border adjacency and 206 capital points for all 200 existing country IDs. Its source metadata records provenance and reviewed exceptions. Read README.md for border and capital policies.
- The existing country session key, country catalog and published category membership remain intact. Original app keyboard shortcuts are gated to the country-map game.
- Run the session, play, mode and map checks before publication. The original play check now derives unread counts from the current release catalog.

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
