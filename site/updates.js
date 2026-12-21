// Newest first. Increase version for every release; keep published entries unchanged.
(function(root){
 'use strict';
 const releases=[
  {version:68,label:'3.47',date:'2026-12-21',title:'Province borders as you zoom',changes:[
   'Zoom in to see US state borders and French regional borders. Zoom closer in France to see department boundaries.',
   'These lines leave city pins, country selections and map guesses available without revealing any names.'
  ],developerNotes:[
   'Map views share a non-interactive border layer below markers. Province games and Province Study keep their own selectable divisions.',
   'Rebuild site/province-borders.json with scripts/build-province-borders.py after changing Province geometry. Shared edges come from the Natural Earth states and IGN 2026 regions and departments. The simplified lines load once on demand.'
  ]},
  {version:67,label:'3.46',date:'2026-12-19',title:'Study provinces by country and division',changes:[
   'Choose France to practise its 18 régions or 101 départements. Filter departments by region, or practise all 50 US states.',
   'Locate places on the map, name them or give their capitals. For French departments, practise numbers in both directions and identify the parent region. For US states, practise postal abbreviations.',
   'In Study, hide or show individual details as you browse. Hiding a department number also removes it from the list and map labels.',
   'Each country, division, game and play style keeps its own progress in this browser. Practising departments within a region counts toward your national total.'
  ],developerNotes:[
   'Province and Study share division definitions, regional membership and map projections. The regions build joins 2026 IGN contours and INSEE geographic region and department tables to existing chef-lieu coordinates.',
   'The original state and department session keys are unchanged. Filtered resets affect only the visible departments and keep the shared timer. The parent-region game always uses all departments.',
   'Removed the leftover scheduler license and stale account-review descriptions. The Cities recall games and Self-check remain local practice features.'
  ]},
  {version:66,label:'3.45',date:'2026-12-19',title:'Recall cities before revealing them',changes:[
   'In Study → Cities → Capitals + major cities, choosing a country leaves “Choose an item…” in the dropdown. No city is highlighted or named until you select one.',
   'Return to “Choose an item…” to hide the city and try the same country again.'
  ],developerNotes:[
   'Keep an empty Study selection for a single country in the extended Cities collection. Map and dropdown country changes both clear the selection. Explicit city selections still persist across reloads.',
   'From the empty selection, Next starts at the first city and Previous starts at the last, including countries with only one city.'
  ]},
  {version:65,label:'3.44',date:'2026-12-16',title:'Choose Study countries on the map',changes:[
   'Click a country outline in any Study collection to apply the same country filter as the dropdown. City pins, water features, provinces and landmarks still open their own details.',
   'Countries stay clickable when a country filter is active. Choosing one outside the selected continent clears that continent filter.',
   'Province now offers a world view for choosing another country, while Collection view returns to the detailed state or department map.'
  ],developerNotes:[
   'A shared Study country-selection handler powers the dropdown, country polygons, microstate markers and maritime country guides. Country input remains separate from feature selection and never changes quiz state.',
   'Province retains its national projections and insets, adds selectable neighbouring-country context, and can render its boundaries on the world map for country navigation. Unsupported Province countries use the same fallback to Countries as the dropdown.'
  ]},
  {version:64,label:'3.43',date:'2026-12-16',title:'Study by collection and country',changes:[
   'Study now offers Countries, Flags, Cities, Water, Province and Landmarks, with continent and country filters.',
   'Choose a country and switch collections while keeping it selected. Cities offers capitals only or capitals plus the curated major cities.',
   'Province shows the 50 US states or 101 French departments with their capitals. It is unavailable for countries without a Province collection.',
   'Previous and Next browse the filtered collection. Select map features or use the item picker, and fit the map to the collection or one item.',
   'Landmark details include a photo and city or nearby locality. Study settings stay separate from game scores and filters.'
  ],developerNotes:[
   'Reused the existing world, flags, curated city targets, Water geometry, Province boundaries/capitals/lake context and 200-landmark manifest. Province data, water-country associations and landmark metadata are lazy-loaded; only the selected landmark photo is requested.',
   'Study water associations are derived offline from the bundled Base/ISO geometries and reviewed coastal lists. Shared waters belong to multiple countries, with a small tolerance for coastline resolution. Source fingerprints are checked before builds; regenerate with scripts/build-study-water-countries.py when those maps change.',
   'Migrated the existing Study selection and water-layer preferences without changing quiz session keys. Province availability follows the chosen country/continent; unsupported country changes return to Countries. Lazy responses update only the current Study view.'
  ]},
  {version:63,label:'3.42',date:'2026-12-15',title:'Reveal and move straight to Next',changes:[
   'In every Self-check game, Reveal now records a Pass and shows Next immediately.',
   'Use Mark as Fail beneath Next if you missed the answer. You can switch it back with Mark as Pass.',
   'Reveal and Next keep the same button position, including with long prompts.'
  ],developerNotes:[
   'Updated shared country, flag, Cities and Water Self-check, both Province games and every Landmarks cue combination. Reveal completes one review with a yes rating; revisions update that rating without adding another review.',
   'Removed the separate Pass/Fail button stage. Saved session namespaces and prior ratings are preserved; typed games and uncovered lists are unaffected.'
  ]},
  {version:62,label:'3.41',date:'2026-12-11',title:'Steady Self-check controls',changes:[
   'Reveal answer, Pass and Next now share the same button position in every Self-check game, with Fail always beside Pass.',
   'Long names and revealed answers no longer push the controls around. On phones, the controls appear before the map or picture.'
  ],developerNotes:[
   'Shared fixed-height two-column action slots cover global Self-check, Province and all Landmarks cue combinations. Variable prompts, answer text and rating revisions follow the controls.',
   'Removed the global rating scroll compensation and Next scroll reset. Keyboard focus stays on the next action without scrolling; typed games and saved session IDs are unchanged.'
  ]},
  {version:61,label:'3.40',date:'2026-12-08',title:'200 landmarks and more precise locations',changes:[
   'Landmarks now includes 200 curated monuments, buildings and natural places around the world. Choose all 200, the 100 Essential landmarks or 100 Further discoveries.',
   'Revealed answers now show the city as well as the country. Rural and natural places show a nearby town or locality with an explicit Near label.',
   'Nearby map markers spread apart when selected, with lines marking their exact locations, so landmarks in the same city stay selectable.',
   'Your existing landmark progress is preserved. Collection filters share progress within each cue combination and play style.',
   'Photos stay below 100 KB each and load on demand, with at most two upcoming photos prepared in picture play.'
  ],developerNotes:[
   'Preserved the first 40 stable IDs and photo identities; appended 160 curated entries with source coordinates, English/French aliases, licensed local photos and image hashes. Essential/Discovery are shared-progress views, not new session namespaces.',
   'Reviewed city/locality labels are merged into the same lazy-loaded manifest before builds, so the more precise answer locations require no additional network request. Location text remains hidden before reveal in both play styles.',
   'The current photo keeps high priority and preloading is bounded independently of collection size. Map-only questions still fetch no photo before an answer reveal.'
  ]},
  {version:60,label:'3.39',date:'2026-12-07',title:'Landmarks: places in pictures and on the map',changes:[
   'A new Landmarks mode starts with 40 monuments, buildings and natural places, including Niagara Falls.',
   'Use Map and Picture together or practise with either cue alone. Type the landmark name, or use Self-check with Reveal, Pass and Fail. Map-only answers reveal a photo and the landmark name.',
   'Each cue combination and play style keeps its own progress, time, failed items and uncovered items. Filter by continent or by monuments and natural places.',
   'Photos are compressed to less than 100 KB each and load only when needed. Picture practice prepares just two upcoming photos, and map-only questions wait until reveal.'
  ],developerNotes:[
   'Added client-side Landmarks sessions using the existing WaterGame and SelfCheckGame models, stable numeric feature IDs, common English/French aliases and a one-time map scene. Base/ISO country and city sessions remain separate.',
   'The small collection manifest is fetched on first mode entry. All 40 photographs are bundled WebP assets (2.64 MB total; max 99,110 bytes, max 900px) with content-versioned local URLs, per-image credits and provenance hashes. Current-photo priority precedes at most two idle-time preloads; map-only prompts request no images.',
   'Photos have generic alternative text before reveal. Credits are accessible from the collection info and Photo credits buttons; answer reveals also show direct photo attribution and licensing links. Source image descriptions are not used as question text.'
  ]},
  {version:59,label:'3.38',date:'2026-12-07',title:'A curated major-city collection',changes:[
   'Capitals + major cities now uses a curated learning list chosen for recognition, geographic orientation and geopolitical usefulness, with no population minimum.',
   'The Base collection adds 248 cities: 11 in China including Hong Kong, 10 in India, 35 in the US including San Juan, 8 in Brazil and 7 in Russia. Capitals remain included separately.',
   'Open the city collection info button to browse the full selection by country and see why each city was included. Every Cities game and Self-check uses the revised list.'
  ],developerNotes:[
   'Explicit membership, stable Natural Earth identities, source coordinates, aliases and selection reasons live in data/curated-cities.json. The idempotent build updates both Base and ISO city targets; the ISO builder no longer auto-adds million-plus places.',
   'Retained per-city progress and capital-only sessions remain compatible. Changed grouped Country → cities completions/ratings reopen once; typed answers still matching the revised set are retained. City counts are generated from active targets, with Hong Kong mapped to HKG in ISO and San Juan deduplicated against Puerto Rico’s capital.'
  ]},
  {version:58,label:'3.37',date:'2026-11-20',title:'Review your uncovered items',changes:[
   'Journey now has a clickable Uncovered count in games with an Uncover action. Open it to see the revealed countries, flags, water features, capitals, states or departments.',
   'Lists show the feature names and follow the current game and collection, just like failed-feature lists.'
  ],developerNotes:[
   'Extended the shared feature-list dialog with an uncovered variant. Providers reuse existing revealed sets and answer statuses; no storage migration or new reveal history is introduced.',
   'Self-check’s required Reveal action remains distinct from typed Uncover completions. Unguess/retry and reset update the Uncovered count and list from the same session state.'
  ]},
  {version:57,label:'3.36',date:'2026-11-15',title:'Random Province Self-check picks',changes:[
   'Province Self-check now picks randomly from the remaining US states or French departments, in both naming and capital games. Rated items stay out of the current pass, and skipping picks another available feature.'
  ],developerNotes:[
   'Replaced the alphabetical next-item traversal with the shared randomIndex picker over unrated features. Existing ratings, timers and resumed current prompts are preserved.'
  ]},
  {version:56,label:'3.35',date:'2026-11-15',title:'Open your failed-feature list',changes:[
   'Click a Journey Fail, Wrong, or Missed count to see the features you struggled with. The list shows feature names, without your submitted guesses.',
   'Typed capital and shape games now show a clickable Fail count too. Lists follow the current game, country collection and play style.',
   'Flag → country reveals its map after completing the typed answer or submitting a Self-check rating. Revealing a Self-check answer alone keeps the map hidden.'
  ],developerNotes:[
   'Added accessible, read-only failure dialogs backed by canonical feature IDs/names. Existing ratings and wrong sets are reused; typed CapitalGame now persists wrong IDs and recovers known uncovered items from legacy sessions.',
   'Distance placement retains distance scoring; its Self-check Fail list uses the same shared dialog. Study has no scored Journey. Border lists show the prompted countries whose rounds had misses or incorrect entries, never the entered text.'
  ]},
  {version:55,label:'3.34',date:'2026-11-12',title:'The rivers behind French department names',changes:[
   'Water now includes the rivers that gave French departments their names, including Orne, Loiret, Ille, Nièvre, Vendée, and both Sèvres.',
   'Use French department rivers to practise this collection in typed play or Self-check. After revealing a river, see its associated departments and numbers. The new rivers are also available in Study.'
  ],developerNotes:[
   'Added an audited namesake manifest and sourced French river courses. Existing global river IDs and courses are retained; new targets use their own IDs without migrating or clearing progress.',
   'The Rivers category now covers the original global fleuves plus French namesake tributaries. Counts are data-driven, and the focused subset reuses existing category/filter and scoring behavior.'
  ]},
  {version:54,label:'3.33',date:'2026-11-12',title:'Answer French departments by number',changes:[
   'In France’s Name provinces game, either the department name or its number is accepted: Paris or 75, Ain or 01. Revealed answers still show both.'
  ],developerNotes:[
   'Added department-code aliases for French department naming only, including 2A/2B, overseas codes and optional leading zeroes. Capital answers and saved progress are unchanged.'
  ]},
  {version:53,label:'3.32',date:'2026-11-10',title:'French departments and Province Self-check',changes:[
   'France now uses its 101 departments. Revealed department answers include their number, for example Gironde (33). Name capitals asks for each department’s administrative capital.',
   'Flag to country in Self-check now stays flag-only, with no map before or after revealing the answer.',
   'Province now offers Self-check: reveal the selected state or department, choose Pass or Fail, and move through the collection without repeats. Ratings can be changed, with separate saved progress and time.'
  ],developerNotes:[
   'Replaced French region geometry and IDs with official 2026 department boundaries and chef-lieux. Department sessions use a new namespace; old region sessions and existing US progress are preserved.',
   'Added a Province-specific answer style and per-country/per-game Self-check sessions, independent of typed scores. Names are accepted with or without the correct department code. Territorial lake selection is unchanged.'
  ]},
  {version:52,label:'3.31',date:'2026-11-10',title:'Major lakes within the country',changes:[
   'Province maps now show only major lakes within the selected country. Nearby foreign lakes are removed, and shared lakes are clipped to the national boundary.'
  ],developerNotes:[
   'Replaced vicinity-only lake selection with national polygon intersection. Minimum in-territory area is 100 km² for US lakes and 20 km² for France. Rebuilds apply the same policy; data cache URLs are refreshed. Decorative lakes remain outside game targets and scoring.'
  ]},
  {version:51,label:'3.30',date:'2026-11-10',title:'French regions and lake outlines',changes:[
   'Province now includes France: name its 18 regions or their regional capitals. Overseas regions appear in separate insets.',
   'Lakes now appear as geographic context on Province maps. They are not questions or selectable game targets.',
   'Switch between France and the United States with separate saved progress for each country and game.'
  ],developerNotes:[
   'Added official French region boundaries and chefs-lieux, a decorative Natural Earth lake layer, country-specific map projections and isolated sessions while retaining the existing USA storage key.'
  ]},
  {version:50,label:'3.29',date:'2026-11-08',title:'US states arrive in Province',changes:[
   'New Province mode starts with the United States: name all 50 states or their capitals on a selectable map, with Alaska and Hawaii insets.',
   'Each game keeps its own progress and timer, with random picks, answer uncovering, unguess and reset.',
   'Review today has been removed. The other practice games and their device-saved progress remain available.'
  ],developerNotes:[
   'Added audited 50-state/50-capital data, D3 Albers USA maps and independent local sessions. DC and territories are outside this state collection.',
   'Removed review UI, scheduler, API routes, account integration, registry generators, review-only tests and dependencies; detached the D1 binding. Existing local practice keys are unchanged.'
  ]},
  {version:49,label:'3.28',date:'2026-11-07',title:'Maritime zones within reach on phones',changes:[
   'Phone players can toggle Maritime zones directly beside the game settings. The control stays available across modes, making small islands easier to find.',
   'Self-check maps now have their own Maritime zones toggle. All controls share the same saved setting.'
  ],developerNotes:[
   'Registered a mobile-only control host and the previously omitted selfcheck-map with the shared maritime control builder. Existing synchronized layer visibility and device persistence are reused; no data or review definitions change.'
  ]},
  {version:48,label:'3.27',date:'2026-10-30',title:'A single Saint Helena flag cue',changes:[
   'Saint Helena now uses its own single flag in gameplay, removing the three-flag giveaway. The reveal explains that this flag belongs to Saint Helena island within the combined ISO entry.',
   'The flag reference keeps Saint Helena, Ascension and Tristan da Cunha’s flags individually labelled.'
  ],developerNotes:[
   'Restored SH artwork from the retained SH-HL source and updated the reproducible artwork builder, audit fingerprint and cached asset versions. New single-v4 review cues preserve previous definitions; only SHN local flag progress reopens.'
  ]},
  {version:47,label:'3.26',date:'2026-10-30',title:'Every extra territory flag explained',changes:[
   'Saint Helena, Ascension and Tristan da Cunha now shows its three distinct island flags together. Caribbean Netherlands likewise shows Bonaire, Sint Eustatius and Saba separately within its combined entry.',
   'Open “50 territory flags” in the footer for a complete visual reference with flag status, scope and sources. National flags retained for places such as Svalbard and Jan Mayen have explicit explanations.',
   'Unofficial designs and special cases are identified after reveal. Corrected flag cues reopen for practice while saved review history is preserved.'
  ],developerNotes:[
   'Added an exhaustive 50-ID flag decision manifest and artwork fingerprints; scripts/write-flag-audit.cjs fails for missing decisions, asset drift or undocumented shared national flags.',
   'SHN and BES previews contain separate real flags, never an invented combined flag. Removed BES from the NLD shared-answer group. New constituent-v3 review cues and targeted local score migration preserve all old history.'
  ]},
  {version:46,label:'3.25',date:'2026-10-29',title:'Territory flags and faster collection switching',changes:[
   'Extra territories show a small parent-country flag beneath their names. Hover or tap it for the relationship; Antarctica has no single sovereign country.',
   'Saint Barthélemy, French Guiana, Guadeloupe, Martinique, Mayotte, Réunion, Saint Pierre and Miquelon, and Wallis and Futuna now use their distinct territorial or local flags. Unofficial designs are identified after reveal. Genuine shared national flags still accept the matching places.',
   'Flag previews are smaller, the next three are preloaded, and the hidden map is no longer repainted for each unanswered flag.',
   'Country collections switch in place without reloading the website. Datasets are cached, and Base, ISO and Extras keep their own correct totals and progress.',
   'All 50 extra areas’ capital/centre entries and exclusions were checked. Corrected flag questions become available to learn afresh; other progress and saved review history are retained.'
  ],developerNotes:[
   'Added 50 display-only affiliations with accessible SVG/WebP badges, Crown-dependency/Kingdom labels, dispute context and the Antarctic exception. Added an explicit 50-area capital audit; existing capital data and exclusions are unchanged.',
   'Restored eight local flag cues, replacing the broad French grouping with France/Saint Martin. Other genuine national-flag groups remain. Artwork provenance and unofficial status are recorded. Bundled 250 WebP previews at 384px, totalling about 1.33 MB, with decoding/prefetch and stable image nodes.',
   'Collection changes pause and save existing models, load cached dataset promises, rebind storage namespaces, and rebuild maps/models without document reload. Extras toggles use existing models. Dependent modes, maritime ownership, Study, categories and reviews reset their view context correctly.',
   'All 4091 prior review IDs and hashes are retained. Changed flag cues use local-v2 IDs; superseded cues are retired from queues without rewriting history or schedules. One-time local flag-score migration preserves a backup and reopens only the eight changed cues.'
  ]},
  {version:45,label:'3.24',date:'2026-10-29',title:'Focus on the extra places',changes:[
   'The Journey counter and progress bar now show the selected country collection’s actual total: 200 for Base or 249 for ISO.',
   'Use Extras only beside the ISO collection button to practise the 50 ISO entries outside Base. The filter works across Countries, Flags, Cities, Self-check and Review today, and shares progress with the full ISO collection.',
   'Journey totals, scores, random questions and manual selection follow Extras only. Other countries stay visible as map context. Cities offers 40 capital/centre locations and 41 extended city locations in this focus.',
   'Flags now use bundled SVG images, so all country and territory flags display consistently across devices. Every ISO map entry, flag and available capital/centre was checked for selection and display.'
  ],developerNotes:[
   'Removed the static /200 Journey denominator and aria-valuemax. Counts, wrong/uncovered totals and completion state derive from the focused country list. Focus filters pools and score summaries while retaining the full game models and ISO storage namespace, so hidden progress is not dropped.',
   'Added explicit 50-entry membership and an extrasOnly preference/query filter. Membership and shared-flag geographic scopes live outside review definition hashes; all 4091 existing item IDs/hashes remain unchanged. Shared flags remain eligible in an extra territory’s own continent/category, and reveal that territory as map context.',
   'Bundled all 250 flag-icons SVGs used by Base/ISO, with MIT licence and content hashes. Shared flag groups retain their existing recognition rules. Automated audit selects/reveals all 249 ISO places, checks all flags, all 239 available capital/centre countries, Extra focus totals and progress retention.'
  ]},
  {version:44,label:'3.23',date:'2026-10-29',title:'Choose your country collection',changes:[
   'Choose Base (the original 200 countries and states) or ISO 3166-1 (249 countries and areas) across Countries, Flags and Cities. The choice stays selected when changing modes.',
   'ISO adds playable territories including French Guiana, Greenland and Puerto Rico. Maps, silhouettes, borders, continent/category filters and city-to-country answers follow the selected collection. Kosovo remains Base-only; Wales is outside ISO 3166-1.',
   'Cities keeps an independent Capitals / Extended choice. ISO offers verified capital or administrative-centre questions for 239 areas; no capital is invented for the remaining areas. Shared national flags accept matching names in the flag-only game.',
   'Base progress is preserved. Free-practice scores and time are separate for each country collection. Review today shares unchanged questions and keeps separate schedules when borders, expected answers or map cues differ.'
  ],developerNotes:[
   'Added a dated 249-entry snapshot from officially-assigned mledoze ISO metadata, Natural Earth map-unit geometry and populated places, plus reviewed coordinate and coastal policies. UMI groups nine islands; SJM includes Jan Mayen. France, Norway and Netherlands are split into their ISO units without changing the Base source files.',
   'A shared button selector reloads into the chosen dataset, restoring the active game, city collection, play style and filters. Existing Base storage keys remain intact; ISO practice uses its own namespace. The same choice scopes review queues and account preferences. Shared national flags are grouped fairly, and ISO maritime guides resolve newly playable territories.',
   'All 3597 existing review IDs and definition hashes are retained. Collection membership is outside definition hashes. Unchanged questions share schedules; changed ISO definitions receive explicit separate IDs. New capital identities are registered. Country collection is independent of the existing city collection. No database schema or historical record is rewritten.'
  ]},
  {version:43,label:'3.22',date:'2026-10-27',title:'Smoother reviews, more flexible practice',changes:[
   'See your result and move to the next question immediately while reviews save in the background. A visible status reports pending saves and connection problems.',
   'Combine several games and city collections with selectable buttons. Overlapping collections keep one schedule for each question.',
   'Try again after a wrong guess, or uncover when ready. Each guess and its timing are retained. Reviews now use all four FSRS ratings: Again, Hard, Good and Easy, with response time informing successful recall.',
   'Self-check now starts with Reveal, followed by Pass and Fail. Change the classification before moving on, including after a scheduled review has saved. Revealing for comparison does not itself count as a failure.'
  ],developerNotes:[
   'Background saves use immutable per-attempt payloads in a bounded, in-memory queue. Sequential acknowledgements cannot repaint later prompts. Uncertain retries reuse the same identifier. Known failures pause advancement; leaving with pending work triggers a browser warning. No persistent offline review queue or conflict merging was added.',
   'Server-derived recall-v2 grading retains all guesses and elapsed times. A failed guess, hint or typed uncover forces Again even after eventual success, following FSRS recall semantics. Unaided success uses task-scaled response-time heuristics for Hard/Good/Easy; these thresholds are application policy, not FSRS equations. Hidden-tab time and Self-check answer-inspection time are excluded. Default ts-fsrs parameters are unchanged.',
   'Self-check corrections append an ownership-scoped, idempotent audit record and atomically replace the current schedule using the original pre-review card and recall timestamp. Optimistic locking rejects stale corrections or changes after a later review. Corrections do not add an FSRS repetition or double-count duration. Old attempts and stable item IDs remain intact.'
  ]},
  {version:42,label:'3.21',date:'2026-10-27',title:'Your reviews, across devices',changes:[
   'Select several continent or category rows at once. Items can match any selected row within a group; continent and category groups still combine.',
   'Sign in with ChatGPT and open Review today for account-backed spaced repetition. Due reviews and new items use one consistent screen across countries, shapes, neighbours, flags, cities and water.',
   'Each challenge has its own learning schedule: recognising a flag with a map is separate from flag-only recall, and naming a city is separate from placing it. Collections and play styles do not duplicate the same question’s schedule.',
   'Reviews use FSRS defaults with Again and Good. Scheduled typed reviews accept small typos but require the canonical English name. Wrong, incomplete, hinted or revealed answers count as Again. Placement reviews use a visible 100 km tolerance.',
   'Review history, schedules and review preferences follow your signed-in account. Internet access and a confirmed save are required before advancing. Free practice and its existing scores remain on your device.'
  ],developerNotes:[
   'Migrated the existing static interface intact from dist/ to site/ and added the Sites Vinext/D1 server layer. Public assets are generated from site/ before builds; project identity and public access are preserved. Dispatch-owned sign-in is used without a custom auth stack.',
   'Authenticated APIs scope every operation to the server-derived user ID, require same-origin JSON for writes, bound payloads, and disable private response caching. D1 transactional batches insert append-only attempt evidence and update the FSRS card using an optimistic version. Payload-hashed per-user attempt UUIDs make network retries idempotent. Timestamp/UUID cursors preserve complete history pagination.',
   'Pinned ts-fsrs 5.4.2 with untouched defaults. The review registry has 3597 challenge IDs, frozen capital identities, definition hashes, raw evidence, hints/reveal flags, before/after memory state and algorithm version. New batches interleave skills and spread countries before sibling facts. Old local completion totals are not fabricated into review history.',
   'Validated service logic with real SQLite, lost-response/offline/cross-device UI flows, multi-category unions, conservative typo and alternate-name rules, and built workerd runtime with actual D1 bindings, authenticated headers and CSRF checks. Browser visual and real hosted sign-in handoff verification remain unavailable.'
  ]},
  {version:41,label:'3.20',date:'2026-10-26',title:'Capital names, with pronunciation guides',changes:[
   'Capital names now include a small IPA pronunciation guide underneath when shown as a question or revealed answer, in both normal games and Self-check.',
   'Countries with multiple capitals show a separate guide for each name, including partial correct answers. Study also includes the guides. Hidden answers stay hidden until guessed, uncovered or self-rated.',
   'Each guide links to its source. Tooltips identify the language or pronunciation variant; approximate guides are marked ≈.'
  ],developerNotes:[
   'Added a synchronous shared pronunciation renderer and 206 capital guides with per-entry language, provenance and approximation flags. English dictionary forms are preferred, with labelled local forms for some names and dictionary-component compounds. Alofi and Avarua use explicitly marked editorial approximations. Attribution is bundled in pronunciation-sources.txt.',
   'Integrated per-name guide pairs into map-name answers, partial capital sets, both recall directions, placement prompts, Self-check question/reveal adapters and Study. Guide nodes are cleared when the question changes and are never rendered for a hidden capital answer. Country-only prompts and answers do not acquire an accidental capital hint.',
   'DOM checks cover all 206 entries and every Cities game/play style, multi-capital lists, Study, source links, dynamic clearing and answer/location secrecy. Existing scoring and saved IDs are unchanged. Browser visual verification remains unavailable.'
  ]},
  {version:40,label:'3.19',date:'2026-10-26',title:'Cities, with a play style for every game',changes:[
   'Capitals mode is now Cities. Capitals only and Capitals + major cities remain available in all four games.',
   'Country → capital/cities, Capital/City → country, and Place capitals/city now support Self-check alongside their normal play style. Your selected style stays active when switching city games or collections.',
   'Self-check hides recall answers and city locations until you rate yourself, then reveals a green or red correction map. Each game and collection saves its own ratings and time, separately from typed answers and placement distances.'
  ],developerNotes:[
   'The newer recall and placement routes previously hid practice-style and forced Self-check off. They now share Self-check routing for filters, keyboard, layout and help. Placement labels its normal style Place on map; text games retain Type answers. Existing capital route IDs and storage keys are preserved.',
   'Self-check adapters use country cards for forward unordered city-list recall, and stable individual city/capital targets for reverse recall and placement. New route/collection session keys isolate ratings; existing map-capital and extended-city Self-check saves remain intact. Country-based placement framing and hidden markers prevent location leaks before rating. Switching style pauses normal-game timers.',
   'DOM regression checks cover all four city games, both collections, persistent style, filters, hidden answers, correction colours/revision, score/reset isolation and saved Self-check placement reload. Existing city, capital recall, placement and Self-check checks are retained.'
  ]},
  {version:39,label:'3.18',date:'2026-10-25',title:'Flags on the map, and clearer Self-check results',changes:[
   'Flags now offers two games: Flags on map shows a selectable map and flag together, while Flag → country keeps the location hidden until you answer or uncover it. Each game saves its own progress and time.',
   'Self-check maps show known answers in green and answers to learn in red. Changing your rating updates the map immediately, including country shapes, flags, capitals, cities, water features, small-country markers and island EEZ guides.',
   'In Bordering countries & waters, the rating colours the neighbouring countries and waters being recalled. The prompted country remains the reference point.'
  ],developerNotes:[
   'Added flags-map route and remembered Flags navigation, with a separate geominator-flags-map-v1 CountrySession. Existing flag-prompt storage remains unchanged. The map game reuses the country map with an inline flag prompt, map/EEZ selection, random picks, retries, uncover and independent reset.',
   'Self-check keeps prepared geometry and paints yes/no result classes from its saved ratings on each refresh. Revisions remove the previous result colour; neutral prompts remain gold. Countries retain their previous ratings, city markers follow their individual rating, and maritime layers use the same correct/wrong sets.',
   'Regression checks cover both flag games and restored navigation, real map clicks, independent completion/reset, map visibility, Self-check colours/revisions across seven games, and extended-city Self-check. Browser visual verification remains unavailable.'
  ]},
  {version:38,label:'3.17',date:'2026-10-24',title:'Capitals, and cities beyond capitals',changes:[
   'Choose Capitals only or Capitals + major cities across the Capitals games. The extended collection includes 598 locations: all 206 listed capitals plus 392 major cities.',
   'Name city uses individual map markers. City → country asks for the country, Place city scores your placement distance, and Country → cities asks for the listed city names in any order. Continent and category filters apply throughout.',
   'Each collection keeps separate progress, scores and time, including Self-check. Removed the Choose a country dropdown from the answer box. Select on the map or use the random/next controls.'
  ],developerNotes:[
   'Added reproducible Natural Earth POP_MAX >= 1,000,000 selection with source hash, retrieval date, metropolitan-estimate policy, capital deduplication and one documented suspect source-record exclusion. Hong Kong and Puerto Rico map to existing CHN/USA answers; the 200 country IDs and original capital sessions are preserved. Regional qualifiers disambiguate repeated city names in reverse prompts.',
   'Extended map naming uses one stable target per city, shared with placement and reverse recall. Collection-specific snapshots isolate old capitals from extended map, recall, placement and Self-check scores. Country → cities retains unordered name-set handling. Placement keeps country-based framing with no pre-submission location clues and the optimized zoom handler.',
   'Regression checks cover collection toggles and reloads, aliases, retries, filters, separate progress/time, exact placement distances, marker selection, hidden placement answers and existing Capitals/Study flows. Browser visual/performance verification remains unavailable.'
  ]},
  {version:37,label:'3.16',date:'2026-10-24',title:'Smoother capital placement maps',changes:[
   'The Place capitals map avoids redundant island redraws while panning and combines zoom detail updates for smoother navigation.'
  ],developerNotes:[
   'Placement now caches island and small-country selections, updates scale-dependent geography only when scale changes, skips unchanged path writes, and coalesces zoom detail work with requestAnimationFrame. Zoom-end flushes pending detail so click coordinates and final island footprints remain accurate. Capital positions remain hidden until submission.'
  ]},
  {version:36,label:'3.15',date:'2026-10-22',title:'Countries and capitals, both ways',changes:[
   'Capitals now includes Country → capital: see a country name and type its capital. Countries with multiple listed capitals require all of them, entered separately in any order.',
   'Capital → country shows a capital name and asks for its country. Each listed capital has its own prompt.',
   'Both text games support your Capitals continent/category filters, retries, uncover, retrying completed prompts, and Tab to skip. Completed prompts do not repeat. Each direction has its own saved score, partial progress, timer and reset.'
  ],developerNotes:[
   'Added capital-recall and country-recall routes under Capitals, with a shared text-only view and independent sessions under geominator-capital-recall-v1. The forward game reuses CapitalGame for all-capitals completion; CountryFromCapitalGame adapts country aliases to 206 stable capital prompts using the existing answer lifecycle.',
   'New game navigation, filter-card routing, keyboard handling and help preserve map Capitals, placement, Study and Self-check flows. Timers pause when leaving either recall direction. No country or capital definitions were changed.',
   'Checks cover reverse aliases, all-prompt completion, unordered partial capitals, duplicate rejection, no-repeat skips, filters and empty selections, reloads, uncover/retry, independent reset and unchanged map-game progress. Browser visual verification remains unavailable.'
  ]},
  {version:35,label:'3.14',date:'2026-10-21',title:'Less reading. Keep practising.',changes:[
   'Self-check answer boxes now start with just I know and I don’t know. Removed the repeated game label, question, instructions and saved-progress reminder.',
   'Next replaces the rating buttons in the same action area. The correction control sits beneath it as a clear button: Actually, I knew it or Actually, I didn’t know.',
   'Capital country prompts stay with the map. On mobile, the action position stays steady when a revealed map expands above it.'
  ],developerNotes:[
   'Shared Self-check markup now places rating and Next controls in a fixed-height top action slot, followed by a bordered revision button and the revealed answer. Removed obsolete question/eyebrow/instruction hooks and redundant visible status copy; retained concise screen-reader status updates.',
   'Capital visual headings retain the country and multi-capital count. Rating focuses Next without scrolling to the reveal and compensates for layout growth above the action slot. All six Self-check UI flows check label removal, control order, opposite revision states, viewport anchoring and unchanged scoring/map reuse. Browser visual verification remains unavailable.'
  ]},
  {version:34,label:'3.13.1',date:'2026-10-21',title:'Cleaner Study selections and EEZ controls',changes:[
   'Study selections use the country-shaped highlight without the browser’s rectangular focus overlay.',
   'Study now includes the same Maritime zones toggle and EEZ guide information as the other maps. The saved visibility setting is shared across maps; island land stays visible when EEZ guides are off.'
  ],developerNotes:[
   'Suppressed SVG item focus outlines and text selection within the Study map, while retaining the selected geography and a shape-following keyboard-focus stroke. Control and picker focus indicators are unchanged.',
   'Registered study-map with the existing shared maritime control builder. Regression checks cover the Study toggle, synchronized visibility/checkboxes, persistence and selecting an island with EEZ hidden. Browser visual confirmation remains unavailable.'
  ]},
  {version:33,label:'3.13',date:'2026-10-21',title:'Study the world. Place the capitals.',changes:[
   'Study is now its own top-level mode. Explore countries and water together, with independent toggles for seas, rivers, straits, lakes and gulfs. Clicking a country shows its flag, name and capitals, without neighbour lists or highlights.',
   'Capitals now includes Place capitals: click a location, adjust your guess, then submit. Your error is measured in kilometres; lower scores are better. Total and average distance are shown, with separate saved progress and time.',
   'Placement prompts cover each listed capital, including countries with multiple capitals. The map shows no capital locations before submission; afterward, compare your guess with the actual location. Completed prompts do not repeat, and continent/category filters apply.',
   'The Name capitals map now uses compact ring-and-dot markers that match the rest of the map. Study selections and water layers stay independent of quiz settings.'
  ],developerNotes:[
   'Replaced the per-game Study play style with a dedicated study game route and one combined country/Water scene. Study retains the existing storage key, migrates prior selections, and persists its own water-layer settings. Removed neighbour, correction-water and capital-pin layers from Study.',
   'PlacementGame stores 206 stable country-ID/capital-index targets in geominator-placement-v1. Scores use great-circle distance with mean Earth radius 6371.0088 km; saved distances are recalculated from valid guesses. One staged click is confirmed before scoring. Duplicate submissions, completed targets and invalid points are rejected.',
   'Placement maps contain country geography only before submission. Clicks are inverted through the active zoom transform and projection, with repeating-world longitude wrapping. Corrections add only the submitted target, guess and connecting arc. New prompts clear all correction geometry; country framing uses geographic centroid, never the target capital.',
   'Added standalone Study, placement, restored-session, click conversion, no-leak, distance, filters, timer, reset and isolation checks. Existing typed/multi-capital and Self-check UI suites cover coexistence and the new ring markers. Browser visual verification remains unavailable after the earlier infrastructure failure.'
  ]},
  {version:32,label:'3.12',date:'2026-10-21',title:'Explore in Study',changes:[
   'Study is now available under Play style in Countries, Flags, Country shapes, Borders & waters, Capitals and Water.',
   'Select map items or use the item picker to see their names and information. Countries show flags, capitals and neighbours; Shapes adds an isolated outline. Capitals has selectable capital locations. Water includes feature types and available outline notes.',
   'Continent and country categories, or Water categories, control your study collection. Small countries and overlapping features can also be selected from the picker. Zoom, world view, selected-item focus and random browsing are available.',
   'Study remembers selected items separately, pauses quiz clocks and leaves scores, partial answers and Self-check ratings unchanged.'
  ],developerNotes:[
   'Added a separate study.js view using the shared country/Water catalogues, map settings, detailed geometry and maritime layers. Country modes reuse one scene; Water uses layered areas, main river courses, dashed connectors and selectable locators. Details and labels are disclosed without submitting to game sessions.',
   'Shared filter routing, keyboard routing and navigation prioritise Study; sidebar cards restore when changing play styles. Study selections persist under geominator-study-v1. Entering Study pauses country, flag, mode and Water clocks. Existing Self-check timers pause through their existing style switch.',
   'DOM checks cover all six study modes, direct map and picker selection, multi-capital details, outlines, filters/empty collections, category toggles, map reuse/zoom, saved selections, style restoration and unchanged quiz progress. Existing UI suites now load Study to check coexistence. Browser visual QA remains unavailable after the earlier browser infrastructure failure.'
  ]},
  {version:31,label:'3.11',date:'2026-10-21',title:'Name every capital',changes:[
   'Countries with multiple listed capitals now require every capital, entered separately in any order. Found capitals and the remaining count stay visible until the set is complete.',
   'Earn one point per country after finding the full set. Alternate spellings never count twice. Partial progress survives country changes and reloads; uncover reveals the full set without a point.',
   'Self-check asks whether you know all capitals of a multi-capital country. Existing country completions are preserved; trying a country again starts a fresh full-set challenge.'
  ],developerNotes:[
   'CapitalGame stores validated canonical capital-name sets per country in the existing session. check accepts each distinct capital without completing the country early. Duplicate aliases are neutral; unguess clears the set; reveal preserves partial entries but awards no point. Legacy correct/revealed answers keep their status.',
   'Capital prompts, progress lists, feedback and focus distinguish partial acceptance from full completion. Tests cover every permutation of the five existing multi-capital entries, persistence, malformed saved data, aliases, timers, reveal/retry and DOM interactions. Capital definitions and country IDs are unchanged.'
  ]},
  {version:30,label:'3.10',date:'2026-10-20',title:'Clearer neighbours, faster map reveals',changes:[
   'Neighbours now asks for land neighbours, seas and oceans only. Gulfs, bays, channels and straits are excluded; the Water game keeps its full collection.',
   'Saved neighbour rounds use the new lists. Removed coastal answers are marked “No longer asked” without adding penalties, while completed countries and timers are retained.',
   'Clarified the ocean-basin rule: Panama’s Caribbean coast counts under the Atlantic basin; Grenada has Caribbean and Atlantic sides.',
   'Map reveals reuse prepared geometry in Self-check. Map rendering and neighbour answer checks also avoid repeated work.'
  ],developerNotes:[
   'Coastal policy 3 removes non-sea/ocean targets, including gulfs tagged as seas. Keep legacy water metadata for answer recognition and neutral migration of former targets. Generator and all 200 country lists use the same policy.',
   'Self-check prepares the correction map with each prompt and reuses its SVG nodes for ratings and revisions. Shape prompts keep their isolated silhouette until reveal. Projection-aware path caches share geometry across repeated world copies; island footprints cache the current zoom scale. Typed correction maps project geometry once at their final area orientation.',
   'Cached normalized border aliases, hoisted repeated water-target/pin calculations, removed duplicate self-check syncs and filter-card moves, and removed unused coastal metadata and flag layout classes. Added target/migration, map-cache invalidation and all-six-game SVG reuse regressions. Browser visual verification remains unavailable; functional DOM and geometry checks cover the changes.'
  ]},
  {version:29,label:'3.9.1',date:'2026-10-20',title:'Get straight to playing',changes:[
   'The Play style button is now called Self-check.',
   'Fixed missing map prompts in Self-check, including Countries, Country Shapes, Capitals and Water. Map reveals after Flags and Borders ratings work too.',
   'Removed the introductory banner and tightened the top spacing, bringing the game and touch controls higher on the page.'
  ],developerNotes:[
   'Self-check SVG visibility now explicitly toggles the hidden attribute. Setting SVGElement.hidden previously changed a JavaScript property without removing the initial attribute, so the global hidden selector kept maps invisible in browsers. HTML flag containers were unaffected.',
   'Removed intro markup and its subtitle/session-note update hooks. Retained a visually hidden page heading. Updated regression checks assert actual SVG hidden attributes across all six games and verify the shorter label and absent intro. Scores, geometry and saved sessions are unchanged.'
  ]},
  {version:28,label:'3.9',date:'2026-10-20',title:'Think it. Tap Yes or No.',changes:[
   'Yes / No self-check is available in Countries, Flags, Country Shapes, Borders & Waters, Capitals and Water. Choose it under Play style to practise without typing.',
   'Recall the answer, then tap Yes, I know or No, I don’t. Either choice reveals the answer; change your rating if needed and tap Next. Rated items do not repeat in the selected collection.',
   'Continent and country categories apply to country games; Water uses its own category filters. Each self-check has its own saved Know / To learn counts and elapsed time, separate from typed scores.',
   'Large touch controls and stacked mobile panels keep practice usable on a phone. Type answers remains available at any time.'
  ],developerNotes:[
   'SelfCheckGame provides independent yes/no ratings, revision, filtered no-repeat pools, persistence and elapsed timers. selfcheck.js renders all six prompt types from the shared geometry/catalogs, preserving hidden geography before Flags/Shapes/Borders ratings and showing full corrections afterwards.',
   'Shared category cards move into the self-check sidebar; source adapters expose read-only country/Water collections. Active self-check intercepts shared filters and keyboard routing without submitting to typed sessions. All ratings use geominator-selfcheck-v1 with independent game entries.',
   'Borders counts one self-rating per country/list. Capitals reveals its capital names; Water retains dashed river connectors and review notes. Empty/finished selections, rating corrections, reset isolation, style restoration and existing typed gameplay are covered by checks.',
   'Browser preview control stalled and was interrupted; browser visual verification is incomplete. Session, DOM integration and existing gameplay checks validate the implementation.'
  ]},
  {version:27,label:'3.8.1',date:'2026-10-19',title:'Rivers, not whole drainage basins',changes:[
   'Reviewed all 48 river outlines. The highlighted answer follows the named main course and documented upper-course continuations; separately named tributaries are excluded. Volta does not highlight all its upstream tributaries.',
   'Removed an unrelated Australian Mackenzie from the Canadian river’s outline. Restored the Upper Yenisei and the Congo’s upper Lualaba course.',
   'Lake and reservoir connectors are now dashed, so they cannot be mistaken for real shorelines or ordinary river stretches. After an answer, outline notes explain special cases and source limitations.',
   'All Water answers, scores and saved progress are retained. The source still generalizes some headwaters, deltas and estuaries; known gaps are described in the outline notes.'
  ],developerNotes:[
   'scripts/river-outline-review.json pins Natural Earth rivernum IDs for all 48 questions, replacing name-only matching. Mackenzie 785 is Australian and is excluded; Canadian 34 remains. Yenisei 145 joins lower 113 at the same endpoint. Congo 37 is the continuous Lualaba upstream of 41/43/45.',
   'rebuild-river-outlines.cjs updates only river geometry, source provenance, notes and river locators in water-data.json. Lake Centerline indexes identify dashed display paths while the full geometry remains the focus/click target. No hand-drawn gap connectors, extra answers or tributary aliases were added.',
   'Reviewed a 48-river plot and source record names, IDs and extents. Saint Lawrence source 23 only covers the upper reach and Tocantins retains a source gap; these limitations are explicitly disclosed rather than inventing coordinates. Natural Earth base, scale-rank, 50m and North America supplement were checked for a Saint Lawrence continuation without finding one.',
   'A river-by-river review and source references are exposed in Water help. Name-bearing notes are populated only after correct/uncover, preserving recall. Browser visual QA is unavailable.'
  ]},
  {version:26,label:'3.8',date:'2026-10-19',title:'Small countries, clearer shapes',changes:[
   'All 27 small countries now use more detailed land outlines. Microstates such as Vatican City, Monaco, San Marino and Liechtenstein have clearer, recognisable silhouettes instead of coarse polygons.',
   'The same improved boundaries appear in Country Shapes, selected-country previews, Countries and Capitals maps, revealed Flags and correction maps, and Water’s land context.',
   'Monaco’s locator now sits on its land. Existing progress, scoring, island visibility and thin border styles are retained.'
  ],developerNotes:[
   'Restored unsimplified Natural Earth 1:10m geometry for 20 small-country entries; seven reviewed replacements use geoBoundaries gbOpen land data (VAT, MCO, SMR, AND, LIE, NRU, SGP). Source IDs, represented years, licenses, URLs and raw hashes are retained in country-detail-sources.json. Coordinates retain six decimals.',
   'Vatican improves from 7 to 154 vertices, Monaco 5 to 840, Saint Lucia 7 to 50, and Singapore 13 to 8070. Shared countries.json feeds every mode; country IDs, aliases, categories, neighbours and session keys are unchanged. Monaco’s inaccurate old locator was corrected.',
   'Country detail is land geometry, separate from EEZ guides. No artificial smoothing or invented coastline is added. Browser visual QA is unavailable; geometry and gameplay checks validate the shared data.'
  ]},
  {version:25,label:'3.7.2',date:'2026-10-19',title:'Natural island borders',changes:[
   'Unselected islands now use the same thin, dark borders as other land. The pale, thick outlines have been removed.',
   'Tiny islands remain visible before selection through a minimum land display size. Zooming in restores their natural scale; island locator dots remain removed.'
  ],developerNotes:[
   'Removed island-specific stroke colors and widths, including state overrides. Islands inherit each map’s ordinary country border and answer-state styling.',
   'Shared landPath renders each subpixel island polygon with a three-screen-pixel minimum longest dimension around its projected center. The minimum shrinks in geographic size on zoom and ceases once the source polygon is large enough. Source geometry, quiz silhouettes, scoring, IDs and EEZ outlines are unchanged.'
  ]},
  {version:24,label:'3.7.1',date:'2026-10-19',title:'See the islands themselves',changes:[
   'Island land outlines are visible before selection, including tiny Maldives atolls. Land stays visible alongside maritime zones and when those zones are switched off.',
   'Removed country locator dots from islands. Tiny mainland countries such as Vatican City and Monaco keep their locator dots. Capital pins and water-feature markers keep their separate purpose.'
  ],developerNotes:[
   'All 200 country geometries already exist; no replacement geometry or artificial island circles were added. Non-scaling coastline strokes make small polygons visible at world scale in Countries, revealed Flags, Capitals, correction maps and Water context.',
   'Shared island classification uses the existing Islands category plus nine countries sharing island land borders. It affects rendering only. Country locator dots and correction-map location circles skip islands; mainland small-country selection, scoring, saved IDs and EEZ behavior remain unchanged.'
  ]},
  {version:23,label:'3.7',date:'2026-10-19',title:'One familiar layout across games',changes:[
   'Flags now shows a large flag in the main panel, with the answer box beside it on desktop. Its revealed map stays in the main panel too.',
   'Countries, Flags, Borders, Shapes, Capitals and Water share consistent sidebar widths, card spacing and answer controls. Borders now separates its country prompt from the answer list.',
   'All games stack the visual or prompt above the answer and progress panels on mobile, with full-width inputs and comfortable touch controls.'
  ],developerNotes:[
   'Shared workspace rules in modes.css unify column widths, breakpoints, card padding, input sizing and filter layouts. Flags keeps its answer card in country-sidebar and moves only the revealed map between modes; its flag has a dedicated prompt card.',
   'Borders keeps its country/difficulty prompt in border-content and its answer form, entries and correction in border-sidebar. Existing IDs, scoring, timers, saved sessions and reveal conditions are retained. Updated DOM checks verify panel ownership and mode restoration; browser visual QA is unavailable in this environment.'
  ]},
  {version:22,label:'3.6.1',date:'2026-10-19',title:'Flags with typed answers',changes:[
   'Removed voice commands and microphone controls from Flags. Type a country name, check your answer, and use Next flag or Uncover country to continue.',
   'Unlimited retries, the full-width mobile layout, map reveals, filters and saved progress remain available.'
  ],developerNotes:[
   'Removed the Flags speech-recognition controller, microphone and spoken-feedback interface, voice-only styles and integration hooks. Retained mobile answer-field sizing and keyboard focus behavior.',
   'Updated the existing DOM integration checks for typed Flags play and removed the obsolete voice controller test. Country IDs, session keys and maritime guides are unchanged.'
  ]},
  {version:21,label:'3.6',date:'2026-10-19',title:'See the sea around the islands',changes:[
   'Island countries now have dashed maritime-zone outlines alongside their land, especially useful for Oceania. Select a sea area to choose the same country in the country or capital map game.',
   'The layer covers 50 island countries and states, plus geographical context for island territories and regions such as New Caledonia, French Polynesia, Guam and Greenland. These context areas do not add quiz answers or change your progress.',
   'Kiribati’s Gilbert, Phoenix and Line groups share one country answer. Revealed flag, shape and border maps also show the guides; hidden recall prompts still reveal no map.',
   'Maritime zones can be toggled on any map. EEZ guides explains the layer, source and distinction between maritime resource rights and territorial sovereignty. Source overlap/joint-regime areas have a distinct dotted style.'
  ],developerNotes:[
   'dist/island-maritime.json contains 126 Marine Regions EEZ WFS records accessed 2026-10-19, simplified to approximately 215KB. It covers all 41 existing Islands-category entries plus nine island countries sharing land borders. Context includes 72 source areas, not 72 new political entities. Direct territory ISO IDs preserve Cook Islands/Niue as separate challenge entries from New Zealand.',
   'scripts/build-island-maritime.py repairs source polygons, fills detailed land holes for outer display footprints, simplifies topology at 0.03 degrees and rounds coordinates. Existing land remains above the layer. Source URL, raw SHA-256, CC BY 4.0 credit and modifications are retained, with small selection metadata in scripts/island-maritime-selection.json. No invented circular buffers are used.',
   'maritime.js supplies a shared cached loader, visibility setting, source/help controls, state-aware SVG paths and aggregate focus features. Land, coastal-neighbour answer data, categories and all 200 saved challenge IDs are unchanged. Mainland countries’ remote island regions and dependent territories are context only; shared regimes do not become extra answers.',
   'Country/Capital sea-area selection uses existing answer flows. Flags remains noninteractive on its revealed map; silhouettes remain land-only until their correction map. Border/shape island close-ups can fit complete maritime extents. Paths rotate with correction maps and repeat across the date line. Layer references from replaced maps are pruned. Mobile map cards grow around the extra control instead of cropping legends.',
   'Geometry checks cover every source feature, finite paths in Atlantic/Pacific projections, date-line chords, hemisphere winding, all 50 mapped IDs, Kiribati groups, associated-state isolation and focus scale. DOM checks cover clickable zones, no name leakage, shared toggles, context-only regions, flag recall/voice and mode restoration. A static geographic QA plot was inspected; browser visual and real-device testing are unavailable.',
   'A separate Territories & constituent countries game is recommended for Wales and missing territories. It is a proposal, not implemented in this release; adding those names to the 200-entry challenge would change scoring and mix overlapping geographic levels.'
  ]},
  {version:20,label:'3.5.2',date:'2026-10-19',title:'Hear the next command',changes:[
   'Voice now shows partial speech as soon as the browser supplies it. A brief pause, the end of speech, or Finish speaking can complete a guess when the browser does not deliver a final transcript.',
   'After a correct answer, “next”, “next please”, “next flag”, “suivant” and similar next commands move on. Success uses a short tone by default; spoken feedback is optional to avoid interrupting recognition in affected browsers.',
   'Restart mic lets you restart listening directly. If no transcript arrives, the game shows microphone, language and browser guidance instead of appearing to listen silently. Country-name matching and unlimited retries are unchanged.'
  ],developerNotes:[
   'User reports distinguish Safari country guesses working but Next not working, and Chrome producing no transcript. These are device reports, not a reproduced browser trace. Avoided changing alias matching or adding fuzzy country validation.',
   'Enabled interimResults and display-only draft text. onend commits a pending utterance; onspeechend/Finish speaking requests stop() for a final, with a 1.2s fallback. A draft stable for 1.8s requests stop() rather than scoring a changing fragment immediately. All timers and draft callbacks are cancelled on round/mode changes, stop and errors; finals win over fallback without double submission.',
   'Recognition startup and no-transcript watchdog status plus explicit restart make silent failures actionable. Next phrase variants are accepted only in the completed phase, so they cannot skip unanswered flags. Optional speech synthesis remains gated; the default short success tone is created in a gesture-unlocked AudioContext. No additional microphone stream or recording/upload endpoint was added.',
   'Regression checks cover interim-only engines, end-of-session results, speechend and explicit finish, final/fallback races, stale drafts, no-transcript restart, Next please, real game adapter, unchanged country play and session behavior. Physical Safari/Chrome microphone testing remains unavailable.',
   'Compatibility references: https://bugs.webkit.org/show_bug.cgi?id=321436 and https://lists.webkit.org/pipermail/webkit-unassigned/2025-March/1212621.html . These reports motivate compatibility handling and do not establish the user’s exact device cause.'
  ]},
  {version:19,label:'3.5.1',date:'2026-10-19',title:'Room to play Flags',changes:[
   'Flags now uses the same main-panel and sidebar layout as the other recall games, with a full-width play area on mobile.',
   'The flag, voice controls and answer field keep their usable width before and after an answer. The revealed map appears beneath the play panel instead of squeezing it into another column.'
  ],developerNotes:[
   'Removed the generic border-content class from flag-content. Its inline-size containment, combined with the Countries workspace’s mobile flex align-items:start rule, allowed the flag container to collapse to its intrinsic width. Flags now has an explicit full-width grid and the recall games’ 310px/290px desktop sidebar, stacking at 780px.',
   'Removed the nested correction-map column split and constrained the voice heading/status to the play panel. The Countries workspace still restores its original layout on mode exit. Existing Flags DOM/voice checks pass; visual browser and real-device verification remain unavailable in this environment.'
  ]},
  {version:18,label:'3.5',date:'2026-10-19',title:'Speak your way through Flags',changes:[
   'Tap Start voice in Flags and allow microphone access. Spoken country names submit automatically; wrong answers keep the same flag active for another try.',
   'Correct answers give spoken feedback, then wait for “next” to show another flag. Say “uncover” to reveal the answer or “stop listening” to turn voice off. English and French recognition are available.',
   'Voice shows what it heard and when it is listening. It pauses during its own feedback and stops when you leave Flags, open a dialog or hide the page. Typing remains available.',
   'Mobile Flags keeps the flag visible and avoids opening the keyboard automatically. Voice availability depends on your browser and microphone/speech permissions.'
  ],developerNotes:[
   'flag-voice.js adds an opt-in Web Speech API controller using SpeechRecognition or webkitSpeechRecognition, final-only utterances, single-turn recognition with foreground restart, and optional SpeechSynthesis feedback. Audio is handled by the browser speech service; Geominator does not record or upload it to a site backend. The UI notes provider processing.',
   'Phase-aware commands accept country guesses before completion and Next afterward. English/French uncover and stop commands are supported. Session identity checks drop stale and duplicate events across rounds, manual/filter changes, feedback and mode switches; speech output suspends recognition to avoid feedback echo. Rapid disconnect loops, permission, capture, language and network failures stop with actionable status.',
   'Voice is never persisted as enabled. Page visibility, pagehide, dialogs and leaving Flags stop capture and speech. Mobile focus no longer forces the keyboard open, and new flags scroll to the flag rather than past it to the form. Existing progress, IDs, timers and scoring are unchanged.',
   'check-flag-voice.cjs covers the recognition state machine, retries, success/Next, uncover/stop, English/French, stale events, synthesis gating, silence restarts, errors and completion. check-mode-ui.cjs --flags-only --voice exercises the real game adapter with a mocked prefixed browser recognizer; the regular flag UI check verifies unsupported fallback. Country play/session checks pass. Real microphone, speech accuracy and mobile browser visual/audio QA remain unverified because browser tooling is unavailable.',
   'API references: https://webaudio.github.io/web-speech-api/ and https://webkit.org/blog/11648/new-webkit-features-in-safari-14-1/ .'
  ]},
  {version:17,label:'3.4.3',date:'2026-10-18',title:'Only unfinished flags in the draw',changes:[
   'Flag suggestions exclude both guessed and uncovered countries. The filter cards show how many unfinished flags remain.',
   'When your selection is complete, requesting another flag shows a completion message instead of leaving the previous answer on screen. Change filters, unguess a country or reset to keep playing.'
  ],developerNotes:[
   'Flag candidate selection checks both completion and reveal sets. Exhausted draws clear the previous selection and never fall back outside the active continent/category filters. Other Countries random-selection behavior is unchanged.',
   'Flag DOM regressions cover repeated draws after correct/uncover, mode and filter changes, restored progress and exhausted filtered pools. Country play and session checks also pass. Browser visual QA is unavailable.'
  ]},
  {version:16,label:'3.4.2',date:'2026-10-18',title:'Keep trying the flag',changes:[
   'Flags now allows unlimited attempts. Wrong guesses keep the same flag active without revealing its name, continent or map location.',
   'Guess correctly or choose Uncover country to reveal the answer and map. Repeated mistakes on the same flag count only once as wrong.',
   'Existing flag progress, timers and filters are preserved.'
  ],developerNotes:[
   'Removed the Flags-specific wrong-answer completion branch so CountrySession.miss records a unique wrong country without completing or revealing it. Correct completion and explicit Uncover retain the map-reveal flow.',
   'The DOM check supports --flags-only and covers blank answers, three wrong retries on the same flag, hidden geography and name, wrong-then-correct, explicit Uncover, next, filters and isolated reset. Existing country play and session checks also pass. Browser visual QA is unavailable.'
  ]},
  {version:15,label:'3.4.1',date:'2026-10-18',title:'Flags first, geography after',changes:[
   'Flags is now a recall challenge: only the flag is shown before you type and submit the country’s name. The map and continent are hidden.',
   'Submitting reveals the correct country and its location, even after a wrong answer. Next flag or Tab starts a new prompt and hides the map again.',
   'Your flag progress, wrong count, timer and continent/category filters are preserved.'
  ],developerNotes:[
   'The Flags answer card moves into a border-style content column. A submitted wrong answer completes the country as revealed/wrong; correct submissions complete it as guessed. Existing geominator-flags-v1 completion and timer state are retained.',
   'Draft map and region hints are hidden, map selection is disabled in Flags, and selection no longer focuses the hidden map before submission. Other Countries interactions retain their original behavior. DOM regressions verify hidden draft geography, both submission outcomes, next/filter transitions, and isolated resets. Browser visual QA remains unavailable.'
  ]},
  {version:14,label:'3.4',date:'2026-10-18',title:'A world of flags',changes:[
   'New Flags mode: select a country on the world map, or press Tab, then name the country from its flag.',
   'Practice all 200 countries and states with the same continent and category cards, map controls, completion scoring, wrong count, uncover and unguess actions as Countries.',
   'Flags saves its own progress and elapsed timer. Switch modes freely; resetting Flags clears only that journey.'
  ],developerNotes:[
   'Flags reuses the Countries workspace and CountrySession behavior with isolated geominator-flags-v1 storage. Existing country IDs and session keys remain unchanged. Continent/category selections are shared with Countries; saved flag progress persists across visits.',
   'Flag display uses the existing country dataset’s Unicode flag emoji, rendered with system color emoji fonts and a neutral accessible label that does not reveal the answer. Appearance depends on platform flag support.',
   'DOM integration covers mode navigation, filter intersections, flag display and hidden silhouette, wrong/retry/correct, uncover/unguess, timers, reset and isolation from Countries and other games. Browser visual QA is unavailable in this environment.'
  ]},
  {version:13,label:'3.3.1',date:'2026-10-17',title:'Fewer unwanted typing suggestions',changes:[
   'Quiz answer fields now ask browsers to turn off saved form suggestions, autocorrection and predictive text across all games.',
   'Answer labels and prompts no longer resemble contact-name or address fields. Typing, accents, Enter to submit and Tab to randomize work as before.'
  ],developerNotes:[
   'The map input is now quiz-input / quiz-response, with neutral answer labels and placeholders. app.js, style.css and the play checks use the new ID; quiz storage and country IDs are unchanged.',
   'All five answer forms and fields use autocomplete=off. Text fields additionally set autocorrect=off, autocapitalize=off, spellcheck=false and writingsuggestions=false. These are browser hints, not a guarantee: Safari may ignore autocomplete=off for its own AutoFill settings. No hidden decoy fields or password-autofill workarounds are used.'
  ]},
  {version:12,label:'3.3',date:'2026-10-17',title:'Separate seas, accurate coastal answers',changes:[
   'Each named coastal sea, gulf or ocean now earns its own point. For Turkey, Aegean Sea, Sea of Marmara, Mediterranean Sea and Black Sea are separate answers. Naming one never completes another.',
   'Correction maps mark only the waters you actually guessed in green. Missed waters remain orange. Alternative names for the same feature are shown as already counted, without a red error.',
   'Saved coastal rounds are rechecked from your original entries, so correct and missed totals may change. Your elapsed time and completed-country history are kept. Older land-only rounds keep their original question lists.'
  ],developerNotes:[
   'Removed containment-based coastalAlternatives and coastalTextAliases from matching and generated metadata. Reviewed regional seas/gulfs now enter coastalWaters as independent IDs; Bay of Bengal, Bay of Biscay and English Channel have coastal-only geometry and true French aliases. The independent Water catalog and its saved IDs remain unchanged.',
   'BorderGame waterPolicy 2 migrates previous coastal round target lists and rejudges stored entry text, preserving timestamps, timers, submitted IDs and land-only snapshots. Both current and historical coastal rounds migrate idempotently. Map classes use exact feature IDs rather than a containing basin; overlapping polygons render largest first.',
   'Regression checks cover Turkey in both input orders, Mediterranean-only maps with missed Aegean/Marmara, true alias deduplication, neutral duplicate presentation, incorrect waters, save migration/reload and all existing game checks. Browser visual QA is unavailable in this environment.'
  ]},
  {version:11,label:'3.2',date:'2026-10-14',title:'Coastal neighbours, lakes and gulfs',changes:[
   'Bordering countries & waters now asks for land neighbours plus coastal seas and ocean basins. Italy includes the Mediterranean Sea; regional names such as Adriatic or Tyrrhenian count under the same sea without duplicate points.',
   'Islands are now playable through their water neighbours. Submitted-round scoring and correction maps include water answers, with green correct, orange missed and red incorrect results. Older submitted rounds keep their original question lists and totals; reset to revisit completed countries with waters.',
   'Water gains independently selectable Major lakes and Major gulfs categories: 42 lakes and 22 gulfs. The Caspian appears in both Seas and Major lakes with one shared answer and one point. The collection now contains 224 distinct features.'
  ],developerNotes:[
   'dist/coastal-data.json defines reviewed principal-country/archipelago coastal groups, regional aliases and five ocean geometries. Distant overseas dependencies do not add coastal answers; sovereign overseas land-border rules are retained. Natural Earth geometry and geographic source references are recorded.',
   'BorderGame receives a separate water catalog and freezes targets/coastal policy on each round. Legacy submitted rounds remain land-only, retaining scores and incorrect counts; unfinished drafts adopt the expanded question. All 200 country IDs are now eligible and submitted countries still never repeat.',
   'Water category membership supports multiple types for the existing Caspian ID. Existing answers, wrong history and timers are preserved. Lake polygons render above land; gulfs render as marine areas. Previously all-enabled category selections include the additions; customized selections are retained.',
   'extend-water-data.py and build-coastal-data.py record selected features and source hashes. Forty-two lake questions include the Caspian and one grouped Aral Sea question; 22 reviewed gulfs use Natural Earth marine polygons. Model, geometry and real-D3 DOM checks cover alias deduplication, historical totals, islands, water correction colors, lake/gulf filters, shared Caspian scoring and existing game/timer regressions. Browser visual QA is unavailable in this environment.'
  ]},
  {version:10,label:'3.1',date:'2026-10-12',title:'Time elapsed in every game',changes:[
   'Time elapsed now appears in every game, including capitals, shapes, Water, and both Easy and Hard border sessions.',
   'Each game saves its own timer. It starts on your first answer, entry or uncover, continues across reloads, stops when the full game is complete, and clears on reset.',
   'Water now shows a wrong count. Each feature missed or uncovered counts once, even if you later answer correctly. The Uncover button is easier to find beside the answer actions.'
  ],developerNotes:[
   'GameTimer adds elapsedMs/startedAt fields to existing mode snapshots without changing session keys or scores. New game timers follow the original country timer’s wall-clock behavior across reloads and mode changes. Capital and water unguess methods resume stopped completion timers.',
   'WaterGame persists a validated set of wrong feature IDs. Revealed features from older saves migrate into this set; previously incorrect attempts were not stored and cannot be reconstructed. Older non-country snapshots start with zero elapsed time because no timing was recorded.',
   'Timer lifecycle tests use an injected clock to cover first interaction, no start on selection/blank answers, independent games, reload, stop on full completion, retry resume and reset. DOM checks cover elapsed displays and Water wrong/uncover behavior. Browser visual QA is unavailable in this environment.'
  ]},
  {version:9,label:'3.0',date:'2026-10-11',title:'Follow the water',changes:[
   'New Water mode: select a sea, river course or strait on the map, then type its name. Explore 71 seas, 48 rivers and 42 straits.',
   'Toggle Seas, Rivers and Straits independently in the Water sidebar to review any combination. Your selection controls the map and random picks.',
   'Water remembers its own progress and categories. Correct answers earn one point per feature; wrong answers can be retried, and Uncover reveals a name without a point. Tab picks another unfinished feature and keeps your zoom.'
  ],developerNotes:[
   'dist/water-data.json contains 161 features derived from Natural Earth 10m marine areas and river centerlines, with source URLs and SHA-256 digests. Main rivers reaching seas or coastal estuaries are reviewed; tributaries are omitted. The Caspian-draining Volga and Ural are included.',
   'Five straits use independently referenced Point geometry. Luzon replaces a degenerate Natural Earth source polygon on Taiwan. Marine centroid locators landing on the country mask are moved inside the water region; river locators sit on the longest represented course. See the reproducible generation scripts and README.',
   'WaterGame uses duplicate-safe completion and aliases. geominator-water-v1 saves categories, selection and answers independently. Modes retains Countries and Capitals navigation/filters; water map attributes avoid country-category selectors. Water geometry is drawn lazily when its mode is opened.',
   'Model, source/geometry and real-D3 DOM checks cover category combinations including empty selections, point/area/course selection, retries, aliases, uncover, reset, Tab/zoom, saved progress and existing game regressions. Browser visual QA is unavailable in this environment.'
  ]},
  {version:8,label:'2.3',date:'2026-10-11',title:'Recognise shapes, review your neighbours',changes:[
   'Border correction maps now show correct neighbours in green, missed neighbours in orange, and incorrect guesses in red when they identify a real country.',
   'New Country shapes game in Countries: identify an isolated outline, then reveal the answer and its neighbours after submission.',
   'Shape scores show correct answers / submitted rounds. Random country and Tab skip unfinished questions without scoring; completed countries do not repeat. The shared continent and category cards work here too.'
  ],developerNotes:[
   'ShapeGame persists independently within geominator-games-v1, checks existing country aliases, and counts exactly one submission per round. Existing country, capital and border progress is retained.',
   'Submitted border outcomes color both catalog geometry and sovereign-owned background territories. Duplicate aliases never turn a correctly guessed neighbour red; unknown names have no map highlight.',
   'All 200 isolated outlines fit with north up. Shape maps reuse shared zoom limits and controls; neighbour context and names appear only after submission. Model, geometry and real-D3 DOM checks cover scoring, reveal timing, no-repeat selection and outcome colors. Browser visual QA is unavailable in this environment.'
  ]},
  {version:7,label:'2.2',date:'2026-10-09',title:'Fresh questions and clearer border stats',changes:[
   'Bordering countries no longer selects countries already submitted in the current difficulty’s session, including after changing filters or reloading. Completed selections offer a filter change or reset.',
   'The border scoreboard now shows rounds, bordering countries asked with correct and missed counts, and incorrect guesses.',
   'Totals update after submission. Skipped drafts do not affect the scoreboard, and duplicate aliases do not inflate the counts.'
  ],developerNotes:[
   'BorderGame.remaining excludes submitted country IDs; start also enforces the no-repeat rule. Saved unfinished repeats from older versions are discarded, while submitted history is retained.',
   'BorderGame.statistics derives submitted rounds, asked, correct, missed and incorrect counts from saved entries. Incorrect counts exclude duplicate aliases; asked equals correct plus missed.',
   'Regression checks cover full 159-country exhaustion, filtered completion, reload/migration, UI random controls and scoreboard arithmetic.'
  ]},
  {version:6,label:'2.1.1',date:'2026-10-09',title:'Sri Lanka’s maritime boundary corrected',changes:[
   'India and Sri Lanka no longer count as land neighbours. Their shared boundary is at sea.',
   'Sri Lanka is now included in Islands and excluded from Bordering countries questions. Islands now contains 41 countries and states.'
  ],developerNotes:[
   'Removed the erroneous IND–LKA adjacency in both directions in mode-data.json and added LKA to categories.js Islands membership.',
   'Source: the 1974 India–Sri Lanka maritime boundary agreement published by the UN Division for Ocean Affairs and the Law of the Sea. See README.md for the treaty link.',
   'Regression checks assert zero Sri Lankan land neighbours, reciprocal removal from India, Islands membership, exclusion from border questions and migration of a saved Sri Lankan question.'
  ]},
  {version:5,label:'2.1',date:'2026-10-09',title:'One set of controls, every game',changes:[
   'The continent and category cards now follow you between games and modes. The duplicate filters above the game have been removed.',
   'Bordering countries now has a Random country button and Tab shortcut, including during an unfinished list. Starting another country discards unsubmitted answers and preserves submitted scores.',
   'Border questions only use countries with land neighbours. During a round, the score maximum remains the total from previous submitted rounds and updates on submission.',
   'After submission, the border correction map appears beside the answer card when space allows, and below it on smaller screens. It disappears for the next country.',
   'Tab selects a random country throughout the games; Shift+Tab navigates controls. All maps share zoom limits, zoom steps, reset controls and repeating east/west panning. Random selections preserve your zoom.'
  ],developerNotes:[
   'The existing continent/category DOM cards are moved into the active sidebar, with mode-aware counts and filter handlers. No duplicate filter controls are created.',
   'dist/map-settings.js centralizes the original country-map projection dimensions, scale extent, zoom step, pan constraint and focus calculation for all maps.',
   'BorderGame.start now replaces a draft and rejects countries without neighbours. Historical scores remain readable; legacy zero-neighbour current rounds are cleared.',
   'Mode and DOM checks cover random replacement, previous-round maximum, zero-neighbour exclusion, sidebar reuse, Tab exceptions, zoom bounds and preservation. Browser visual QA is unavailable in this environment.'
  ]},
  {version:4,label:'2.0',date:'2026-10-08',title:'Countries, capitals and connections',changes:[
   'Choose Countries or Capitals, then pick a game. Continent and category filters are shared by all games in a mode; each mode remembers its own filters.',
   'New Bordering countries game: name every land neighbour of a randomly selected country. Easy checks each entry immediately; Hard checks the complete list on submission.',
   'Earn one point per distinct correct neighbour. The cumulative score maximum grows with submitted rounds and stays hidden during open rounds. Review green correct answers, red incorrect answers, the complete list and a close-up map after submitting.',
   'New Name capitals game: choose a country or capital pin on the map, use the country picker or play randomly. English spellings, common alternatives and unaccented names are accepted.',
   'Country map progress is retained. Capital progress and separate Easy and Hard border sessions are saved on this device.'
  ],developerNotes:[
   'dist/game-core.js implements duplicate-safe border scoring and capital completion. dist/modes.js owns mode navigation, per-mode filters, game UI, map pins and geominator-games-v1 persistence.',
   'dist/mode-data.json contains border adjacency and 206 capital points for all 200 existing country IDs. Its source metadata records provenance and reviewed exceptions. Read README.md for border and capital policies.',
   'The existing country session key, country catalog and published category membership remain intact. Original app keyboard shortcuts are gated to the country-map game.',
   'Run the session, play, mode and map checks before publication. The original play check now derives unread counts from the current release catalog.'
  ]},
  {version:3,label:'1.2',date:'2026-10-07',title:'Find your next island',changes:[
   'New By category tracker: Islands (40 countries and states with no international land border) and Landlocked (45 with no open-sea coastline).',
   'Select a category to limit Tab and Random country. Combine it with a continent, click it again to clear it, or choose All categories. Progress carries across filters.',
   'Category counts include guessed and uncovered countries, just like the continent tracker. Completed or empty filters never pick outside your selection.',
   'New update history highlights releases you have not checked on this device. Opening What’s new marks the current releases as read.'
  ],developerNotes:[
   'dist/categories.js contains the reviewed category membership and source references; dist/app.js applies the continent/category intersection and maintains both trackers.',
   'dist/updates.js is the release-history source. Run node scripts/write-changelog.cjs after changing it to refresh CHANGELOG.md.',
   'scripts/check-play.cjs covers category selection, empty intersections, completion, unguessing, counts, and unread-update persistence.'
  ]},
  {version:2,label:'1.1',date:'2026-10-07',title:'A calmer success animation',changes:[
   'Unguess this country now uses explicit site styling, preventing the browser’s native accent-color flash after a correct answer.',
   'The green success animation and existing game behavior are retained.'
  ],developerNotes:['The fix removes native button appearance in dist/style.css and refreshes the stylesheet cache version.']},
  {version:1,label:'1.0',date:'2026-10-07',title:'Geominator joins the workspace',changes:[
   'Published the existing 200-country map challenge in the shared workspace and added Joe TheDoe as an editor.',
   'This copy retains the existing game: continent filters, unlimited guesses, uncover and unguess, elapsed time, and saved progress.'
  ],developerNotes:['Use geominator-workspace for current work. The separate geominator-site folder belongs to the original personal publication. Earlier personal-site changes are documented in README.md rather than reconstructed here.']}
 ];
 const updates={releases,latest:releases[0].version,unreadSince(version){return releases.filter(release=>release.version>version);}};
 if(typeof module==='object'&&module.exports)module.exports=updates;
 else root.GeominatorUpdates=updates;
})(typeof globalThis==='object'?globalThis:this);
