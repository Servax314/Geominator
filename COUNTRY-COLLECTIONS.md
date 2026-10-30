# Country collections

Base is the existing, unmodified 200-entry dataset: 193 UN members, Palestine, Vatican City, Kosovo (legacy ID UNK), Taiwan, Cook Islands, Niue and Western Sahara.

ISO is exactly the 249 `officially-assigned` entries in the dated mledoze snapshot. It is not Base plus 249: the collections overlap in 199 entries. Kosovo remains in Base only; Wales is a subdivision and is not added by ISO 3166-1. This is membership in a geographic code list, not a statement of sovereignty.

`site/country-collections.json` bundles the ISO geometry, metadata, cities, categories, EEZ-name mapping and provenance. It includes 50 entries outside Base. Existing high-detail geometry is retained; France, Norway and Netherlands use their separate ISO footprints. French Guiana, Svalbard/Jan Mayen and Caribbean Netherlands do not overlap their former parent footprints. Kosovo remains muted geographic context. All nine UMI map units are grouped, as are Svalbard and Jan Mayen.

The builder is reproducible with `python scripts/build-country-collections.py /path/to/ne_10m_admin_0_map_units.geojson /path/to/ne_10m_populated_places.geojson`. Source URLs and hashes are embedded. The tracked metadata and coordinate snapshots are build inputs. Metadata is ODbL, Natural Earth is public domain, and the REST Countries snapshot is MPL-2.0. Coordinate choices prefer matched Natural Earth places. Brades is used as Montserrat's government seat (https://www.gov.ms/contact-us/).

## Gameplay and availability

One country-collection choice applies across Countries, Flags and Cities, including every game and Self-check. An in-page dataset switch preserves the active game, city collection, play style and continent/category selections. Country collection is independent of Capitals / Extended cities. The selection is browser-local; signed-in review history and schedules remain account-backed.

ISO has 239 areas with a verified capital/administrative centre, and 245 individual centre locations. No questions are created for ATA, ATF, BES, BVT, HKG, HMD, IOT, MAC, TKL or UMI: these lack a single current capital/verified target under this snapshot's policy. In particular, historical City of Victoria is not treated as Hong Kong's capital; military/research stations and a rotating Tokelau seat are not forced into capital questions. ISO Extended still includes the major city Hong Kong. The existing million-plus threshold is retained. Puerto Rico's San Juan becomes a capital target rather than a duplicate major-city target. ISO has 391 additional major cities and 636 total city locations.

Base country answers retain their existing sovereignty-level overseas-neighbour policy. ISO questions use territory-level neighbours: Brazil and Suriname → French Guiana, Canada → Greenland, Spain → Gibraltar, Saint Martin ↔ Sint Maarten. Gulf/bay/channel/strait exclusions are retained. Explicit additional coastal answers are recorded in `data/iso-coastal-waters.json`; sea/ocean definitions follow the existing source and reviewed policy. Country groups have no automatic parent/child completion outside shared flag recognition.

Flags use bundled compact previews, including commonly used territorial/local designs. Known shared national flags are explicit groups. In typed flag-only practice any matching canonical place name is accepted and the shared group is completed together; map-cued flags require the selected territory. Self-check reveals the matching group. Scheduled flag-only questions show shared flags once and accept any matching place name. This avoids requiring an arbitrary name for identical artwork. Flag usage does not imply sovereignty.

## Storage and review identity

Every existing Base practice key remains unchanged. ISO practice keys add `-iso3166-1`. This prevents changed border questions and collection totals from corrupting Base scores. Reset affects only the current dataset/game. Water and Study preferences remain independent.

Review item membership is `countryCollections: ['base', 'iso']` or a single collection. Membership is not part of a definition hash. All 3597 pre-existing IDs and hashes remain unchanged. Identical questions share their ID. Different ISO expected answers, geographical cues, country contexts and shared-flag definitions get an explicit `:iso` ID, so the scheduler cannot mistake one question for another. Existing stored attempts/schedules are never rewritten. The API defaults legacy preferences to Base and validates `countryCollection`. Each read/write still derives and scopes ownership on the server.

The country collection buttons wait for background review saves and switch in place, without reloading the document. Cached dataset promises avoid repeated downloads and parsing. Base and ISO browser scores are intentionally separate; they are not fabricated into FSRS history. `REVIEW-DESIGN.md` describes the unchanged scheduling and atomic-save model.

## Extras-only focus (29 October 2026)

The ISO selector has a persistent **Extras only · 50** toggle. This is a filter over the existing ISO collection and uses the same storage and review IDs. It includes the 50 ISO IDs absent from Base, not “249 minus 200”: the sets overlap in 199 because Kosovo is Base-only. Other countries remain visible map context and available as neighbour answers, but cannot become focused prompts or manual targets. Turning the filter off restores the full ISO view without discarding any stored progress. A game reset still clears that game's entire country-collection progress, as explained in its reset dialog.

Journey totals, wrong counts and score summaries use the focused entries. The model retains all ISO answers/rounds so filtering cannot erase progress. Extras has 40 capital/centre areas/locations and 41 extended city locations (the additional major city is Hong Kong). The ten unavailable centre entries remain excluded under the same documented policy.

Review focus is an account preference and a validated query filter. Shared-flag cards carry geographic membership for their matching territories, so the French flag remains available under Saint Martin/North America without duplicating a schedule. Distinct territorial flags now have their own cues (see below). Water is excluded by Extras only, because it is a country focus.

Flags are local SVGs from https://github.com/lipis/flag-icons, under MIT. All 250 Base/ISO codes are bundled in `site/vendor/flags/`; the licence and dated content-hash manifest accompany them. Rendering does not depend on operating-system emoji support and reveals no country name in an unsolved image's accessible text.

### Affiliation badges (2026-10-29)

`site/country-affiliations.json` is display-only context for all 50 ISO extras. The 49 associated areas show a small sovereign/realm flag beneath their visible names; Antarctica explicitly has no single sovereign country. Hover, keyboard focus or touch focus exposes the relationship text. Crown dependencies are labelled as dependencies of the Crown, and Aruba/Curaçao/Sint Maarten as constituent countries of the Kingdom, rather than parts of the UK/Netherlands respectively. Administered disputed areas retain claim context in the label. These badges never appear before a hidden country answer is revealed, and do not alter review definitions, flags used as questions or saved state.

Relationship references: [UK Crown dependencies](https://www.gov.uk/government/publications/crown-dependencies-jersey-guernsey-and-the-isle-of-man), [Kingdom of the Netherlands](https://www.government.nl/themes/government-and-democracy/caribbean-parts-of-the-kingdom/question-and-answer/what-are-the-different-parts-of-the-kingdom-of-the-netherlands), [Antarctic Treaty Article IV](https://www.ats.aq/e/antarctictreaty.html), [Chagos treaty status, October 2026](https://commonslibrary.parliament.uk/research-briefings/cbp-10512/). Other affiliations follow the existing Natural Earth sovereignty metadata and collection ownership policy. This snapshot requires review if administrative arrangements change.

### Distinct local flags and loading (2026-10-29)

`data/territory-flags.json` records eight corrections: BLM, GUF, GLP, MTQ, MYT, REU, SPM, WLF. Distinct local/territorial flags replace France in those questions and Study; national administrator badges still use France. Reveal notes explain unofficial/local status. France/MAF remains a genuine shared national-flag group: the often-copied blue-triangle Saint Martin design is spurious and is not used. BES, SHN, SJM and UMI represent multiple islands; one constituent island’s flag is not substituted for the combined ISO area. Bouvet and Heard/McDonald retain Norway/Australia because no separate flag is verified.

Art sources and modifications are documented in `site/vendor/territory-flags/ATTRIBUTION.txt`. `site/vendor/flags/webp-manifest.json` records the 250 previews, SVG inputs, hashes and sizes. Previews are at most 384×288, about 1.33 MB total. Current images are reused across rerenders; upcoming three typed/Self-check/scheduled flags are decoded in advance. Hidden flag-only maps skip per-question repaints.

Old flag definitions are frozen in `data/review-flags-v45.json`; changed cues use explicit `local-v2` review IDs. Retired definitions remain available for history but have no active collection membership. No saved schedule or history is rewritten. Local flag practice migration backs up the old ISO snapshots and reopens only the eight corrected flag cues; country/capital progress is unchanged. All 4091 previous IDs and hashes remain intact.

`data/iso-extra-capital-audit.json` lists the expected own capitals/centres and the ten deliberate exclusions for all 50 extras. It checks that none is replaced by its administrator’s capital. No capital was changed by the flag fix; Brades remains the Montserrat government seat, and Washington DC is not a UMI question.

### Complete flag audit (2026-10-30)

The earlier blanket exclusion of combined ISO areas is superseded for SHN and BES. Their game previews show three separate constituent flags with gaps; reveal notes identify the order and explain that there is no single distinct flag for the whole grouping. The collection retains its strict 249-entry membership. All 50 extras have an explicit status, source and artwork hash in `data/iso-flag-audit.json`; `scripts/write-flag-audit.cjs` verifies coverage and artwork and generates the user-facing `site/flag-audit.html` reference, linked in the footer. SJM/BVT use Norway, HMD Australia, UMI the USA, and MAF France for documented reasons. MAF's October 2026 selection process is pending formal adoption, planned for December. Antarctica's proposal and New Caledonia's Kanak flag are explicitly scoped.

SHN/BES/NLD have new `constituents-v3` flag review IDs. `data/review-flags-v46.json` freezes former definitions; their histories are retained but superseded cues leave active queues. Local progress migration backs up previous state and reopens only these three flag cues. Run write-flag-audit, prepare-review, country-collection and review checks when changing this mapping. Constituent artwork sources and licences are in the existing flag attribution file.

### Single Saint Helena cue (2026-10-30)

The three-flag SHN quiz preview was too revealing. Gameplay now uses only the actual Saint Helena island flag, with its limited scope explained after reveal. ISO country membership and country answers retain the combined entry. The reference still labels all three constituent flags separately. The artwork builder and flag audit pin this choice. New `single-v4` SHN flag review IDs retain former definitions in `data/review-flags-v47.json`; targeted local migration reopens only SHN flag progress.
