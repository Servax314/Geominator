# Geominator

Flags mode is a recall challenge: only a random flag is prompted, with the map and region hidden until a correct answer or Uncover country. Wrong answers allow unlimited retries of the same flag without revealing the answer; each missed country counts once as wrong. Correct guesses and Uncover reveal the country and its location. Next flag / Tab hides the map and selects another unfinished flag. Continent/category filters, completion and wrong scoring, uncover/unguess, and zoom controls remain available. All 200 country IDs and existing flag progress/timers are preserved under `geominator-flags-v1`; Reset affects only Flags. Flag emoji appearance follows device support.

A static world-map country challenge: click a country and type its name. An elapsed timer begins on the first guess or uncover; there is no time limit or life limit. It contains 200 entries: 193 UN members, Palestine, Vatican City, Kosovo, Taiwan, Cook Islands, Niue, and Western Sahara. Dependent territories appear as geographic context, not challenge entries.

Serve `dist/` with any static HTTP server. D3 is vendored locally. Browser progress is stored locally under `geominator-countries-v1`; no account or database is needed.

## Files

- `dist/index.html`: game interface and metadata
- `dist/style.css`: responsive layout
- `dist/app.js`: repeating map, answer checking, progress, keyboard focus, and optional browser WebMCP tools
- `dist/session.js`: session persistence, unique wrong-country history, and elapsed-time lifecycle
- `dist/countries.json`: geometry and the country answer catalog
- `dist/categories.js`: reviewed category membership, definitions, and source references
- `dist/updates.js`: website release history and unread-release helper
- `CHANGELOG.md`: generated release history with developer notes for collaborators

The country metadata is separate from the game logic so future challenge modes can reuse it. Countries and Capitals modes now reuse the 200-entry catalog. The original country quiz keeps its session ID and progress.

## Data and licenses

Boundary data: Natural Earth 1:10m admin-0 countries, public domain: https://www.naturalearthdata.com/about/terms-of-use/
Country metadata: https://github.com/mledoze/countries (ODbL). The derived country dataset is distributed under ODbL: https://opendatacommons.org/licenses/odbl/1-0/
D3 7.9.0: ISC license, https://github.com/d3/d3/blob/main/LICENSE

Recognition and borders differ by source. Inclusion is for geographical completeness, not a sovereignty claim.

## Session rules

Incorrect guesses and uncovered answers each mark a country wrong once per session. Uncovered countries count as completed. Unguessing removes completion and any current uncovered status, preserving wrong history. The timer starts on the first submitted guess or uncover, continues across reloads, stops at full completion, and resumes if a completed country is unguessed. Reset clears the entire session. Existing device progress is migrated without losing completed countries.

The map uses a repeating equirectangular projection for continuous east/west panning. Continent counts derive from the challenge catalog. Run `node scripts/check-session.cjs` for the session lifecycle checks and `node scripts/check-play.cjs` for random selection, keyboard shortcuts, selection retention, and all-200 completion.

## Keyboard and random play

Each random selection draws uniformly from the currently unexplored countries with browser-generated random values, excluding the current country if another choice is available. Correct guesses and uncovers keep the completed country selected, with its name and completion color visible. Incorrect guesses stay selected for retrying. Tab and Random country explicitly select the next unexplored country and preserve the current zoom.

Tab picks a random unexplored country anywhere during play; Shift+Tab retains normal control navigation and dialogs retain normal keyboard navigation. The answer form appears only for an unexplored selected country, ready for typing, including after map clicks. It is hidden when no country is selected or the country is guessed or uncovered; unguessing restores it. Typing with no selected country picks one; typing while a completed country is selected does not change the selection. Completed countries can still be inspected and unguessed through View completed countries.

The By continent tracker doubles as a random-selection filter: click a continent row to choose it and draw an unexplored country from that continent. Tab and Random country both use the same filter. Click the active row again or All continents to return to worldwide picks. Progress is retained across scope changes. A completed continent has no random picks until a country is unguessed; it never falls back silently to another continent. Manual map selections still work anywhere.

## Returning to an old quiz

On page load, a quiz started more than 12 hours ago opens as a blank session with zero completion, wrong count, and elapsed time. A bottom-left notice offers to restore the previous quiz for 15 seconds. Its deadline survives refreshes; dismissal, expiry, or a submitted guess/uncover in the new quiz ends the offer. Continuing restores completion, wrong history, uncovered status, and the elapsed timer, and renews the session for 12 hours. Open quizzes are never interrupted by this age check. Legacy running quizzes use their existing start timestamp; older completed records without a timestamp get one 12-hour migration window.

Map shapes and dots do not select countries just by receiving focus and are outside the page’s sequential focus order. Tab chooses an unexplored country; Shift+Tab navigates page controls. Completed countries remain accessible by clicking the map or using View completed countries to inspect or unguess them.

## Categories

By category matches the continent tracker's appearance and completion counts, including uncovered countries. Islands contains 41 challenge entries with no international land border. It includes Australia, Fiji, São Tomé and Príncipe, Cook Islands, and Niue. Bridges and causeways do not constitute land borders. Countries sharing an island with another country are excluded; Cyprus is excluded because it borders the UK's sovereign base areas. Landlocked contains 45 challenge entries without an open-sea coastline, including countries bordering the Caspian Sea.

Membership derives from the existing [mledoze country metadata](https://github.com/mledoze/countries), retrieved on 2026-10-07, with the [Cyprus sovereign-base correction](https://commonslibrary.parliament.uk/research-briefings/cbp-10540/). The source digest and membership snapshot are recorded in `dist/categories.js`. This derived metadata is distributed under ODbL, like the country catalog.

Category and continent filters intersect. Islands plus Oceania picks only unfinished island entries in Oceania. Clicking an active row or its All button clears only that filter. Counts show full-category progress independently of the active continent. Neither empty intersections nor completed filters fall back to other countries. Manual map selection still works anywhere. Clearing filters, reset, unguess, and switching categories preserve the existing session rules.

## Update history for collaborators

The footer's What's new button shows release history with dates, versions, and New labels. `geominator-updates-read` in browser local storage records the latest release each device has checked; opening the dialog acknowledges the current releases. It is independent of quiz progress and survives quiz reset. Fresh devices show the available workspace history as unread. History starts with the workspace publication; it does not reconstruct undocumented personal-site releases.

For each user-visible release, prepend an entry to `dist/updates.js` with the next integer version, date, user-facing changes, and collaborator notes. Run `node scripts/write-changelog.cjs` to regenerate `CHANGELOG.md` and refresh cache versions in `dist/index.html` for edited browser assets. The same release entries drive the website and the project changelog. Run the existing play and session checks before publishing.


## Modes and games (2.0)

Countries offers Name countries (the original map quiz) and Bordering countries (text recall). Capitals offers Name capitals. The continent and category sidebar cards apply their intersection to every game in a mode. The same DOM cards move between game sidebars; there is no duplicate top filter bar. Countries and Capitals remember separate filters. The cards show progress appropriate to the active game: country completion, capital completion, or distinct border questions submitted at the selected difficulty. Border-game filters determine the question country, never the required neighbouring answers; filter changes draw a new question and discard unsubmitted answers. Manual capital map selections may choose countries outside the current random filter.

New progress lives under `geominator-games-v1`; `geominator-countries-v1` is unchanged. Easy and Hard border games have independent persisted rounds and score totals. Switching modes, games or difficulties resumes each game. The border maximum is the sum of all neighbours in submitted rounds. While a round is open the maximum stays at the previous submitted-round total. The scoreboard reports submitted rounds, neighbours asked (correct and missed), and incorrect guesses. All totals remain at the last submission while a draft is open. Easy shows immediate correctness; Hard keeps proposals neutral until submission. Duplicate aliases count only once. Submission is idempotent. Random country, Tab or a filter change can replace an unfinished list at any time without submitting it. Countries with no neighbours are excluded from new questions (159 eligible countries). Historical island rounds remain in saved history; an old zero-neighbour current question is cleared. The Islands filter therefore has no eligible questions in this game and reports the empty scope without falling back.

Capital mode accepts one listed capital per country, supports Latin-script English spellings without accents or punctuation, and places each capital pin at its city coordinates. Correct completion earns one point; uncover completes without a point. Repeated guesses cannot award more points. Unfinished countries are drawn without replacement within the active filters; completed countries can be reopened. For multi-capital entries any listed capital is accepted. Special administrative-seat and disputed-capital notes appear with the correction.

### New data and conventions

`dist/mode-data.json` is derived from [mledoze/countries](https://github.com/mledoze/countries) (ODbL) and [Natural Earth populated places](https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-populated-places/) (public domain), retrieved 2026-10-08. Source SHA-256 digests are recorded in the JSON. Country metadata licensing remains ODbL. Capital points missing in the populated-places match were manually supplied for Yaren, Ngerulmud, Ciudad de la Paz, East Jerusalem and Laayoune. Reviewed names and multi-capital cases include Sri Lanka, Bolivia, Eswatini, South Africa, Palestine, Mongolia, San Marino and Western Sahara.

Borders include international land boundaries of sovereign overseas territories, mapped to the existing 200 answers. French Guiana maps to France, Gibraltar and Cyprus sovereign base areas to the UK, Saint Martin to France, Sint Maarten to the Netherlands, and Greenland to Denmark. Boundaries are made symmetric. Maritime boundaries, bridges, causeways and leased military bases are excluded. This preserves the existing Islands category definition. Disputed boundaries follow the country catalog. The correction map provides separate area views for distant territories; very small borders such as Hans Island may not resolve in the existing map geometry.

Reviewed corrections and references:

- [Canada–Denmark land boundary on Hans Island, 2022 treaty](https://www.canada.ca/en/global-affairs/news/2022/06/boundary-dispute.html).
- [Cyprus sovereign base boundaries](https://commonslibrary.parliament.uk/research-briefings/cbp-10540/), consistent with the existing Islands correction.
- [Ciudad de la Paz capital decree, 2 January 2026](https://www.guineaecuatorialpress.com/noticias/decreto_ley_por_el_que_se_declara_la_ciudad_de_la_paz_djibloho_capital_de_la_republica_de_guinea_ecuatorial). Malabo is no longer accepted as the current capital.
- [Indonesia capital transition: Jakarta remains the capital pending transfer](https://jakartaglobe.id/news/constitutional-court-confirms-jakarta-still-indonesias-capital-not-nusantara).
- Sri Jayawardenepura Kotte and Colombo are accepted for Sri Lanka; Sucre and La Paz for Bolivia; Mbabane and Lobamba for Eswatini. Nauru uses Yaren as its government seat; Switzerland uses Bern as its federal city. Palestine accepts East Jerusalem and Ramallah with a status note. Western Sahara accepts Laayoune/El Aaiún with a status note.

New source files: `dist/game-core.js`, `dist/modes.js`, `dist/modes.css`, `dist/mode-data.json`, and `dist/map-settings.js`. Run `node scripts/check-modes.cjs` and `node scripts/check-maps.cjs` alongside the original session/play checks. No runtime external geography API is required.

Optional DOM integration: make `linkedom` 0.18.x available through `NODE_PATH`, then run `node scripts/check-mode-ui.cjs`. It uses real D3 and DOM nodes with browser-only focus/zoom hooks supplied, checking mode switching, hard-mode concealment, correction rendering, map pins and session isolation. This does not replace browser visual QA.


## Shared controls (2.1)

`dist/map-settings.js` retains the original country map's 1000×600 equirectangular canvas, 1–20 zoom range, 1.7 zoom button step, vertical pan constraint and three repeated world copies for continuous east/west panning. The country, capital and correction maps all use these settings. Random country selection keeps scale; manual capital map clicks keep the view, and the picker uses the shared focus calculation. Border corrections start with a close-up, retain the previous map scale on subsequent questions, and also offer explicit Fit neighbours and World view controls.

Tab picks another country during play in all games. Shift+Tab, modified key combinations, dialogs, native selectors and mode/game navigation keep normal keyboard behavior. Holding Tab does not repeatedly draw countries. Typing off the input focuses the available answer like the original game. The correction map shares the border answer region, side by side from 1280px viewport width and stacked below at narrower widths, and is hidden immediately when a new question starts.


### Sri Lanka correction (2.1.1)

On 2026-10-09 the inherited India–Sri Lanka land-adjacency error was removed in both directions. Their boundary is maritime: the [1974 agreement published by the UN](https://www.un.org/Depts/los/LEGISLATIONANDTREATIES/PDFFILES/TREATIES/LKA-IND1974BW.PDF) defines it in the waters from Palk Strait to Adam’s Bridge. Sri Lanka has no international land neighbours and now belongs to Islands (41 entries). There are 159 eligible Bordering countries questions. Existing saved scores are computed against corrected adjacency, and a saved Sri Lankan current question is cleared by the existing zero-neighbour migration. Country and capital progress are retained.


## Border completion and scoreboard (2.2)

Random, Tab and filter-driven selection exclude every submitted country ID in the active difficulty session. The same completion set survives reload and filter changes. A fully completed scope does not fall back or loop; its controls disable and the user can change filters or reset. Easy and Hard retain their separate existing sessions. Submitted legacy repeated rounds are retained as history, but the country cannot be selected again. An unfinished legacy repeat is discarded on restore.

The scoreboard derives **rounds**, **bordering countries asked**, **correct**, **missed**, and **incorrect guesses** from submitted rounds. Asked equals correct plus missed. Incorrect means a proposed non-neighbour or unrecognized name; duplicate aliases do not count again. Skipped and open drafts do not enter any total, so the current question’s neighbour count is never exposed. Reset clears completion and totals for the selected difficulty.

### Country shapes and border result colors (2.3)

Country shapes uses the same Countries continent/category selection and all 200 country IDs, including islands. Each north-up country outline is scaled to fit independently with no surrounding geometry or labels. Submitting one country name (existing aliases and unaccented forms accepted) ends the round, reveals the answer, and displays land neighbours on the correction map. The score is correct answers / submitted rounds. Skipped drafts do not score; submitted questions do not repeat until reset. Shape progress is saved independently under `shapes` in `geominator-games-v1`; existing sessions remain intact. Outline and correction zoom controls use the shared map settings.

Border corrections color correctly guessed neighbours green (`#579375`), missed neighbours orange (`#ed9c48`), and resolvable incorrect country guesses red (`#db655e`). Unknown text has no country geometry to highlight. Duplicate aliases do not override correct results. Sovereign-owned background territories use the same owner outcome; the Area selector exposes overseas regions. The selected country remains gold unless itself incorrectly proposed. Wrong guesses elsewhere remain visible by panning or using World view.

### Water mode (3.0)

`dist/water-data.json` contains 161 reviewed questions: **71 seas, 48 rivers and 42 straits**. Natural Earth 1:10m [marine areas](https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_10m_geography_marine_polys.geojson) and [rivers/lake centerlines](https://www.naturalearthdata.com/downloads/10m-physical-vectors/10m-rivers-lake-centerlines/) were retrieved on 2026-10-11. URLs and SHA-256 digests are recorded in the JSON. Natural Earth data is [public domain](https://www.naturalearthdata.com/about/terms-of-use/).

Seas use Natural Earth’s `sea` classification, including named inland seas. Straits use `strait` plus the Dardanelles and Øresund. Rivers are a curated selection of main rivers reaching a sea or major coastal estuary (including the Caspian), matching *fleuves* rather than tributaries. The Missouri, Ohio, Darling and Blue Nile are excluded. Segments sharing a reviewed river name are grouped, including upstream/local spellings for the Rhine, Yangtze and Yellow River. Colorado is restricted to the North American course; the Argentine river with the same name is excluded. This is a substantial starting catalog, not every water feature worldwide.

Bering, Hormuz, Dover and Sunda are Point locators missing from the source marine polygon catalog, respectively sourced from [Wikidata Q11769](https://www.wikidata.org/wiki/Q11769), [GeoNames 287878](https://www.geonames.org/287878/strait-of-hormuz.html), [Wikidata Q159898](https://www.wikidata.org/wiki/Q159898) and [Wikidata Q192790](https://www.wikidata.org/wiki/Q192790). Wikidata structured data is CC0; the GeoNames locator is CC BY (credit: GeoNames). Luzon Strait’s source polygon is a near-degenerate sliver on Taiwan, so it is replaced with the locator at 21°N, 122°E in the [VLIZ Marine Regions gazetteer](https://marineregions.org/gazetteer.php?id=4323&p=details). Each override keeps its source URL in the feature properties. Marine polygons are generalized geographic guides, not maritime boundaries; river courses may omit headwaters or delta branches.

The Water map renders country borders as context, selectable marine areas, river courses with wider click targets, and locator markers. Unfinished names stay hidden. English source names, available French marine names, reviewed common river alternatives and unaccented forms are accepted. The independent Seas/Rivers/Straits toggles control both map visibility and random picks, and an empty selection is supported. Correct answers earn one point per feature; incorrect answers allow retries; uncover marks completion without a point. Completed features leave the random pool. `geominator-water-v1` saves answers, selection and categories separately from all existing game sessions. Score counts the complete Water catalog; category counts show completion within each type. Tab, zoom limits, zoom buttons, reset and repeating horizontal panning use the same map settings as other modes. Map rendering is deferred until opening Water.

To reproduce the catalog, obtain the two exact source GeoJSON inputs from the URLs/digests in `water-data.json`, then run `python scripts/build-water-data.py <marine.geojson> <rivers.geojson>` and `node scripts/locate-water.cjs`. The latter derives river mid-course points and moves marine centroid locators off land while keeping them inside their source region. Run `node scripts/check-water.cjs` and the existing checks; the DOM check requires linkedom via `NODE_PATH`.

### Elapsed time and Water mistakes (3.1)

Every progress card now includes **Time elapsed**. The original Countries map timer remains intact. `GameTimer` supplies independent clocks for Capitals, Country shapes, Easy borders, Hard borders and Water. Each starts on its first valid answer/proposal/submission/uncover (selection, empty answers and random skips do not start it), continues as wall-clock time across reloads and mode changes, and stops when the full catalog for that game is completed. A retry after capital/Water completion resumes its clock. Game reset clears its clock and progress. Category/filter changes do not reset elapsed time. Each mode snapshot saves `elapsedMs` and `startedAt` alongside existing progress. Older non-country snapshots contain no timing history and therefore begin at zero on their next answer. The original Countries 12-hour return policy is unchanged.

Water tracks a distinct set of wrong feature IDs, matching the Countries game: an incorrect answer or uncover adds a feature once. Further wrong answers, uncovering it again, correctly retrying it, or removing its completion do not clear or inflate that history. Reset clears it. Legacy uncovered features are recovered from `answers[id] === 'revealed'`; old incorrect attempts were not stored and cannot be reconstructed. The Uncover button stays available beside the actions for a selected unfinished feature, reveals its name without a point, and records it as wrong. `scripts/check-game-timers.cjs` tests clock persistence, lifecycle boundaries, isolation and Water wrong-history migration with an injected clock.

### Coastal neighbours, major lakes and major gulfs (3.2)

The border game asks for land neighbours and reviewed named coastal waters. Every named sea, gulf, bay, channel or ocean is a separate answer. Turkey includes Aegean Sea, Sea of Marmara, Mediterranean Sea and Black Sea; naming Mediterranean never answers Aegean or Marmara. Italy includes Mediterranean, Adriatic, Tyrrhenian, Ionian and Ligurian seas in addition to six land neighbours. Only alternate names of the same feature share a point. Countries across water remain incorrect country guesses. This is geographical coast adjacency, not international maritime-boundary adjacency.

`dist/coastal-data.json` contains reviewed target IDs for all 200 countries, five ocean geometries and three coastal-only features (Bay of Bengal, Bay of Biscay, English Channel). **Coastal answers cover the principal country and its main archipelago, excluding distant overseas dependencies.** Existing sovereign overseas land borders remain unchanged. References include [Natural Earth marine areas](https://www.naturalearthdata.com/downloads/10m-physical-vectors/), [World Factbook geography](https://www.cia.gov/the-world-factbook/about/archives/2021/), the [Marine Regions IHO gazetteer](https://marineregions.org/gazetteer.php?id=2356&p=details) and [Türkiye’s foreign ministry map](https://www.mfa.gov.tr/site_media/html/maritime_delimitation.pdf). `scripts/build-coastal-data.py` records the reviewed coastal table and exact geometry source digest. Containment is never an alias relationship.

All 200 countries are playable, including islands with coastal answers. Scores update on submission only. Map colors and correction lists use the same exact feature IDs: correct green, missed orange, resolvable incorrect red. Smaller water polygons render over containing basins; a correct parent never paints an unguessed child green. Duplicate true aliases are neutral and do not add points or errors. Version 3.3 rechecks saved coastal rounds from their original entry text with the distinct-water targets (`waterPolicy: 2`), including submitted current rounds. This corrects historical scores and denominators without inventing guesses, clearing elapsed time, or allowing completed countries to repeat. Subsequent saves are idempotent. Older land-only rounds retain their original targets and recognition policy. Shapes still reveal land neighbours only; country categories, country IDs and session keys are unchanged.

Water now has **224 unique features**, with category counts of 71 seas, 48 rivers, 42 straits, 42 major lakes and 22 major gulfs. The sum of category counts is 225 because the original Caspian Sea ID belongs to both Seas and Major lakes, sharing its saved answer, score and wrong history. Forty-one new lake questions cover a reviewed selection of major natural lakes; North/South Aral remnants and North/South Lake Eyre components are grouped. English/French names and reviewed alternatives such as Lac Léman, Lake Nyasa and Kati Thanda are accepted. Great Salt Lake and Lake Maracaibo are also included; Maracaibo uses Natural Earth’s coastal-lagoon geometry. The Southern Ocean can be recognized as an incorrect guess but is not an answer for the catalog’s principal coastlines. Lake and gulf extents are generalized Natural Earth snapshots, not present-day shoreline surveys; shrinking/seasonal lakes can change. Lakes render over land context so their polygons remain visible.

New geometries derive from [Natural Earth 10m lakes](https://www.naturalearthdata.com/downloads/10m-physical-vectors/10m-lakes/) and marine areas, retrieved 2026-10-14 (public domain). Source URLs and digests are stored in `water-data.json`. Regenerate the original catalog with `build-water-data.py`, append the reviewed lakes/gulfs with `python scripts/extend-water-data.py <lakes.geojson> <marine.geojson>`, derive click locations with `node scripts/locate-water.cjs`, and generate the coastal metadata with `python scripts/build-coastal-data.py <marine.geojson>`. Existing Water IDs and saves are retained. The formerly all-enabled three-category setting expands to all five; customized/empty settings are kept. `check-coastal.cjs`, updated `check-water.cjs`, and the DOM check validate the expanded scoring, geometry, selectors and save migration alongside the original checks.

## Flags controls

Type the country name and submit with Enter or Check answer. Wrong guesses allow unlimited retries; a correct guess or Uncover country reveals the map. Use Next flag or Tab to continue. Flags retains its own saved progress and filters.

## Island maritime guides

The map now includes an optional, default-on EEZ guide layer around 50 reviewed island countries/states (all 41 Islands-category entries plus GBR, IRL, HTI, DOM, IDN, PNG, TLS, BRN and CYP). These are display/selection footprints around islands, not new land or sovereign-country borders. Existing land and the 200 quiz IDs remain unchanged. Sea-area selection uses the same country answer in Countries/Capitals. Flags and shape recall prompts retain their hidden geography; guides appear on their revealed maps. Water uses the areas only as background context. The visibility setting is shared across maps under `geominator-maritime-visible`.

The 126 source areas include 72 context areas (not 72 independent entities), including dependent territories, island regions and shared/overlapping maritime areas. They are not new quiz targets. Kiribati’s three source groups map to KIR; COK and NIU retain their own entries despite the source’s association with New Zealand. Actual EEZ outlines can be disjoint. Claim overlaps and joint regimes retain a distinct style and do not alter land-border or coastal-water scoring.

Source: Flanders Marine Institute (2026), [Marine Regions EEZ WFS](https://www.marineregions.org/webservices.php), snapshot accessed 2026-10-19, Maritime Boundaries v12-based live layer, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). [Methodology](https://www.marineregions.org/eezmethodology.php). We repair geometry, fill detailed land holes for outer footprint rendering, simplify at 0.03 degrees with topology preservation, and round coordinates; coastlines are drawn separately above the guides. The derived data records the source query, raw SHA-256, modifications and attribution. These educational guides are not legal or navigational boundary data.

Rebuild with Shapely installed: download the public WFS URL in `scripts/island-maritime-selection.json` to a scratch raw JSON file, then run `python scripts/build-island-maritime.py <raw-json> scripts/island-maritime-selection.json`. Run `node scripts/check-maritime.cjs` and the existing map/play/DOM checks.

For expanded content, the recommended next game in Countries mode is **Territories & constituent countries**, with separately switchable sets for UK constituent countries (including Wales), overseas territories and named island regions, clear status/parent labels, and independent progress. This is a proposed extension; it has not been added to the current country challenge.

## Shared game layout

All games use a visual or country-prompt column and a shared-width answer/progress sidebar (340px, 300px below 1050px). At 780px and below, the visual comes first and the full-width answer/progress panels follow. Flags has a dedicated flag panel, keeping geography hidden until a correct answer or uncover. Borders keeps its country/difficulty prompt in the main panel and its typed list in the sidebar; correction geography appears only after submission.

Island polygons use ordinary thin dark country borders. Subpixel polygons receive a three-screen-pixel minimum longest dimension around their projected center, shrinking back to natural scale on zoom, so tiny atolls remain visible before selection and with EEZ guides disabled. Island country locator circles are omitted; mainland microstate dots remain. Capital pins and water-feature markers are separate. Rendering classification combines the existing Islands category with the nine shared-island countries; category membership and quiz IDs are unchanged.

## Detailed small-country silhouettes

All 27 `small` entries use unsimplified land boundaries with six-decimal coordinates across every mode. Twenty use Natural Earth 1:10m; Vatican City, Monaco, San Marino, Andorra, Liechtenstein, Nauru and Singapore use reviewed geoBoundaries gbOpen ADM0 land geometry. `dist/country-detail-sources.json` records exact source IDs, represented years, raw hashes and licenses. geoBoundaries sources include OpenStreetMap/Wambacher (ODbL), Wikimedia Commons (public domain), and Singapore Urban Redevelopment Authority (ODbL). Credits are available in What’s included. These are source snapshots, not live coastline surveys.

Regenerate with `python scripts/improve-small-country-geometry.py <natural-earth-geojson> <geoboundaries-cache-dir>`; the cache contains `<ISO>.geojson` and `<ISO>-meta.json` from the source API. Existing country IDs and answer metadata are retained; Monaco’s locator is corrected.

## River outline review (2026-10-19)

All 48 river questions have explicit Natural Earth source-river IDs in `scripts/river-outline-review.json`; `dist/river-outline-review.json` also lists selected records and source notes. Use `node scripts/rebuild-river-outlines.cjs <ne_10m_rivers_lake_centerlines.geojson>` after rebuilding/extending Water. This changes river geometry/locators only and preserves all feature IDs and aliases. Named main courses include documented local-name continuations, not whole tributary networks. Volta tributaries remain separate; lake/reservoir centerlines are schematic dashed connectors.

The review excludes the Australian Mackenzie (785), includes the Canadian Mackenzie (34), restores Upper Yenisei (145 alongside 113), and restores upper Lualaba (37 alongside Congo 41/43/45). Source-limited gaps remain explicit: Saint Lawrence only includes its upper reach, and Tocantins has a mid/lower-course gap. No synthetic straight lines fill gaps. Per-river notes appear only after an answer; help links the full review. Raw source hash and references are in `water-data.json.source.riverOutlineReview`.

## Yes / No self-check

Choose **Yes / No** under Play style in any of the six games. Recall the answer, rate Yes/No, inspect the reveal, optionally change the rating and press Next. Flags/Shapes/Borders hide map context until rated; Countries/Capitals/Water show their map prompt. Borders rates the full list as one card. Selected filters determine the no-repeat collection.

`dist/selfcheck.js` uses shared source geometry and `SelfCheckGame` in game-core.js. `geominator-selfcheck-v1` stores independent ratings, current cards and elapsed time per game. Typed scores and session keys are preserved. Shared continent/category cards and Water’s category card move into the self-check sidebar while active. Reset clears only the active self-check game. `check-selfcheck.cjs` and `check-selfcheck-ui.cjs` cover rating/next/revision, filters, independent scores, reveals and restoration.

Self-check SVG visibility uses the `hidden` attribute explicitly (SVG does not use the HTML `hidden` property). The intro banner has been removed; navigation now leads directly to the workspace. The Play style selector is labelled **Type answers / Self-check** (or **Place on map / Self-check** for placement).

Version 3.19 renames the mode to **Cities**, retaining internal capital route IDs and all saved sessions. All four city games expose play styles for both Capitals only and Capitals + major cities. New Self-check sessions use country cards for Country → capital/cities, and individual location IDs for Capital/City → country and placement. Collection-specific keys keep reviews separate from typing, distance scores and other Self-check games. Filters and Tab route to the active style; switching style pauses the normal game clock. Text recall hides its map until rating. Placement shows country context without the city marker, then reveals the location in green/red. Collection changes rebuild the scene so added city locations never reuse a capitals-only map. The city DOM checks cover ratings, revision, filters, game/style transitions, reset isolation and saved placement Self-check reload.

## Curated major cities (3.38)

**Capitals + major cities** uses the explicit editorial selection in `data/curated-cities.json`. Recognition, geographic orientation and geopolitical usefulness determine membership; population is source context only. Each city has a selection reason, a stable Natural Earth ID, coordinates, aliases and its Base/ISO country mapping. The collection info dialog lists all additions and their reasons by country.

Base adds 248 cities across 73 countries to the existing 206 capital locations. Its additional-city budgets are China 11 (10 mainland plus Hong Kong), India 10, US 35 (34 plus San Juan), Brazil 8 and Russia 7. Algeria keeps Algiers only. ISO maps Hong Kong to HKG and removes the duplicated San Juan addition because it is already Puerto Rico's capital, yielding 247 additions plus 245 centres. Capitals only is unaffected.

Run `node scripts/build-city-data.cjs` after editing the manifest. The same idempotent builder runs before production builds and updates city membership in both runtime files without rebuilding country geometry, flags or capital metadata. The ISO collection builder consumes the same explicit selection and never adds cities by population. `scripts/build-city-data.py` remains a compatibility entry point and takes no Natural Earth input argument.

Per-city answers, ratings and placement results retain their IDs; retired questions drop out of active scores and prompts. Grouped Country → cities completions and Self-check ratings for countries with changed city sets reopen once. Valid typed partial answers are retained and canonicalised through aliases. The `citySelection` marker prevents repeating that migration on later visits. Capital-only sessions retain their own storage and contents. `check-city-data.cjs` audits budgets, canonical examples, aliases and both collection mappings; `check-city-ui.cjs --curation-migration` exercises legacy progress.

## Landmarks (3.39)

Landmarks starts with 40 worldwide places, split equally between built landmarks and natural places. It is a single naming game with independent Map and Picture question cues; one or both stays enabled. Type answers uses the shared `WaterGame` model (retry, correct, Uncover, try again); Self-check uses `SelfCheckGame` (Reveal, Pass/Fail, revise). A map-only question requests its photo after a correct answer or Uncover, or Self-check Reveal. Picture-only keeps the map hidden. Generic image alternative text and marker labels hide the answer before reveal; attribution is available from the credits buttons and displayed beside revealed photos.

`site/landmarks.js` keeps `geominator-landmarks-v1` sessions separately for `map:type`, `picture:type`, `map-picture:type` and their `:selfcheck` equivalents. Continent and kind filters combine. Tab/random skip completed items with unbiased remaining-item selection; clicking a visible map marker can revisit an item. Fail and Uncovered use the existing shared read-only list dialog. Reset clears only the active cue/style journey. Reload and navigation preserve cues, style, selected item, scores and elapsed time. The mode has no effect on existing Base/ISO questions or sessions.

`site/landmark-data.json` is fetched only on first mode entry. Photographs are local WebP assets under 100 KB each and at most 900px (2.64 MB total), with content-hash URL versions. The current photo has high fetch priority. Only picture cues preload, at most two queued upcoming items at low priority after the current image loads; preloading runs at idle time. The next-item queue uses those same items, so preparation benefits the next prompt. Map-only questions fetch no photo before reveal. The map reuses available country geometry and creates its SVG scene once; picture-only entry does not build it. No external image service is called while playing.

`data/landmark-image-provenance.json` stores Commons metadata, source URLs and image hashes. `scripts/build-landmark-assets.py` explicitly refreshes the 40 seeds and their licensed photos; it requires Python/Pillow and network access and is not run during builds. `check-landmark-data.cjs` audits all assets, hashes, aliases, photo budgets and cross-border context. `check-landmarks-ui.cjs` covers all cue/style journeys, request timing/preload limits, scoring, filters, failed/uncovered lists, completion and navigation; `--resume` checks a picture-only reload without map construction.

## Expanded landmarks and city context (3.40)

The collection now has 200 explicit entries: 100 Essential and 100 Further discoveries. The collection buttons filter one shared set of answers within each cue combination and play style. All 200 remains the default; continent and built/natural filters combine with the collection selection. Journey totals and failure/uncovered lists follow the chosen collection. Existing progress for the original 40 entries keeps its stable IDs, aliases, coordinates, photo paths and photo hashes.

Every revealed answer includes a reviewed city or nearby locality plus its country context. Rural sites use an explicit **Near** prefix. Extended natural features can also show a note identifying the representative map point or photographed section. Location text stays empty and hidden before reveal in both Type answers and Self-check. `data/landmark-localities.json` contains the sourced labels; `scripts/merge-landmark-localities.cjs` joins them into the same runtime manifest before builds, so city context adds no network request. The runtime manifest is compact JSON. Source/curation seeds are retained in `data/landmark-expansion-manifest.json` and asset provenance records.

The expansion keeps the per-photo 100 KB / 900px limits and two-image preloading cap. Collection size does not change how many photographs are requested for a prompt. Picture-only entry still avoids constructing the map; map-only prompts still wait for reveal before requesting any photograph.
