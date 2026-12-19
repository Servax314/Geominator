# Geominator

Geography practice games authored in `site/`, served through the Sites Vinext integration. All practice progress is stored on the visitor’s device. Review today, its account UI, APIs, scheduler and database binding have been removed.

`npm run build` audits flag artwork and copies authored assets into generated `public/` before building `dist/`. Use the Sites build and publication helpers to deploy. Preserve `.openai/hosting.json` and the Site identity.

Province and Study share division definitions in `site/province-catalog.js`. The US covers 50 states, their capitals and [postal abbreviations](https://pe.usps.com/text/pub28/28apb.htm) from the state IDs. France covers 101 geographic départements, their codes and préfectures, plus 18 régions and their chefs-lieux. The [2026 INSEE geographic classification](https://www.insee.fr/fr/information/8740222) supplies region membership and administrative seats. The [IGN administrative contours](https://www.data.gouv.fr/datasets/contours-administratifs) supply regional boundaries. Geographic divisions can differ from elected local authorities. The region builder excludes overseas collectivities outside the INSEE region table.

Rebuild states with `scripts/build-province-data.py` and departments with `scripts/build-france-province-data.py`. Then run `python3 scripts/build-france-regions.py SOURCE_DIRECTORY --download` to join regional chef-lieu commune codes to the existing department capital coordinates. Each data file records its sources. Validate with `node scripts/check-province-data.cjs`, `node scripts/check-france-province-data.cjs`, `node scripts/check-province-ui.cjs` and `node scripts/check-study-ui.cjs`.

Progress stays in local storage per country, division, exercise and style. Department filters narrow the displayed scores and reset scope while sharing the national timer. The parent-region exercise ignores the filter to avoid showing its answer. Study preferences are separate from practice results.

Run relevant `scripts/check-*.cjs` checks. DOM checks use linkedom supplied through NODE_PATH. Regenerate CHANGELOG.md with `node scripts/write-changelog.cjs` after adding a release to `site/updates.js`.

Province lakes use national-boundary clipping. Minimum lake area within the selected territory is 100 km² in the US and 20 km² in France. Shared lakes show only the domestic portion. `scripts/restrict-province-lakes.py` applies the policy after a source rebuild; run `scripts/check-province-lakes.py` with Shapely 2.x available to validate it.

Water includes a French department-river collection, documented in `data/french-department-rivers.json`, with official BD TOPAGE courses in `site/french-department-rivers.json`. `scripts/merge-french-rivers.cjs` merges it idempotently while retaining existing global river IDs/geometries. The focused Water filter also scopes Self-check, while Study includes the expanded catalog.

Journey Fail/Wrong/Missed counters open read-only lists of canonical failed features via `site/failures.js`. Lists never contain submitted guesses. Typed capital failures persist as feature IDs; Self-check uses existing Fail ratings. Flag-to-country maps appear after completion in typing or after a submitted Self-check rating.

Games with an Uncover action also expose a clickable Journey Uncovered count. Its read-only dialog uses existing revealed sets/statuses and the same canonical-name rendering as failed-feature lists. Self-check Reveal is not treated as an Uncover completion.
