# Geominator

Geography practice games authored in `site/`, served through the Sites Vinext integration. All practice progress is stored on the visitor’s device. Review today, its account UI, APIs, scheduler and database binding have been removed.

`npm run build` audits flag artwork and copies authored assets into generated `public/` before building `dist/`. Use the Sites build and publication helpers to deploy. Preserve `.openai/hosting.json` and the Site identity.

Province covers the 50 United States states and their capitals (excluding DC and territories), plus the 101 French departments and their chefs-lieux. Province offers typed answers and Self-check (Reveal, Pass/Fail, Next), with separate progress. French department answers display Name (code). Lakes are decorative context, never question targets. It has separate local scores per country for Name provinces and Name capitals. Source provenance is embedded in `site/provinces/USA.json`; rebuild with `scripts/build-province-data.py` and validate with `node scripts/check-province-data.cjs`.

Run relevant `scripts/check-*.cjs` checks. DOM checks use linkedom supplied through NODE_PATH. Regenerate CHANGELOG.md with `node scripts/write-changelog.cjs` after adding a release to `site/updates.js`.

Province lakes use national-boundary clipping. Minimum lake area within the selected territory is 100 km² in the US and 20 km² in France. Shared lakes show only the domestic portion. `scripts/restrict-province-lakes.py` applies the policy after a source rebuild; run `scripts/check-province-lakes.py` with Shapely 2.x available to validate it.
