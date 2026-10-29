# Country collections

Base is the existing, unmodified 200-entry dataset: 193 UN members, Palestine, Vatican City, Kosovo (legacy ID UNK), Taiwan, Cook Islands, Niue and Western Sahara.

ISO is exactly the 249 `officially-assigned` entries in the dated mledoze snapshot. It is not Base plus 249: the collections overlap in 199 entries. Kosovo remains in Base only; Wales is a subdivision and is not added by ISO 3166-1. This is membership in a geographic code list, not a statement of sovereignty.

`site/country-collections.json` bundles the ISO geometry, metadata, cities, categories, EEZ-name mapping and provenance. It includes 50 entries outside Base. Existing high-detail geometry is retained; France, Norway and Netherlands use their separate ISO footprints. French Guiana, Svalbard/Jan Mayen and Caribbean Netherlands do not overlap their former parent footprints. Kosovo remains muted geographic context. All nine UMI map units are grouped, as are Svalbard and Jan Mayen.

The builder is reproducible with `python scripts/build-country-collections.py /path/to/ne_10m_admin_0_map_units.geojson /path/to/ne_10m_populated_places.geojson`. Source URLs and hashes are embedded. The tracked metadata and coordinate snapshots are build inputs. Metadata is ODbL, Natural Earth is public domain, and the REST Countries snapshot is MPL-2.0. Coordinate choices prefer matched Natural Earth places. Brades is used as Montserrat's government seat (https://www.gov.ms/contact-us/).

## Gameplay and availability

One country-collection choice applies across Countries, Flags and Cities, including every game and Self-check. A deliberate dataset reload restores the active game, city collection, play style and continent/category selections. Country collection is independent of Capitals / Extended cities. The selection is browser-local; signed-in review history and schedules remain account-backed.

ISO has 239 areas with a verified capital/administrative centre, and 245 individual centre locations. No questions are created for ATA, ATF, BES, BVT, HKG, HMD, IOT, MAC, TKL or UMI: these lack a single current capital/verified target under this snapshot's policy. In particular, historical City of Victoria is not treated as Hong Kong's capital; military/research stations and a rotating Tokelau seat are not forced into capital questions. ISO Extended still includes the major city Hong Kong. The existing million-plus threshold is retained. Puerto Rico's San Juan becomes a capital target rather than a duplicate major-city target. ISO has 391 additional major cities and 636 total city locations.

Base country answers retain their existing sovereignty-level overseas-neighbour policy. ISO questions use territory-level neighbours: Brazil and Suriname → French Guiana, Canada → Greenland, Spain → Gibraltar, Saint Martin ↔ Sint Maarten. Gulf/bay/channel/strait exclusions are retained. Explicit additional coastal answers are recorded in `data/iso-coastal-waters.json`; sea/ocean definitions follow the existing source and reviewed policy. Country groups have no automatic parent/child completion outside shared flag recognition.

Flags use the existing regional flag-emoji approach, including commonly used territorial flags. Known shared national flags are explicit groups. In typed flag-only practice any matching canonical place name is accepted and the shared group is completed together; map-cued flags require the selected territory. Self-check reveals the matching group. Scheduled flag-only questions show shared flags once and accept any matching place name. This avoids requiring an arbitrary name for identical artwork. Flag usage does not imply sovereignty.

## Storage and review identity

Every existing Base practice key remains unchanged. ISO practice keys add `-iso3166-1`. This prevents changed border questions and collection totals from corrupting Base scores. Reset affects only the current dataset/game. Water and Study preferences remain independent.

Review item membership is `countryCollections: ['base', 'iso']` or a single collection. Membership is not part of a definition hash. All 3597 pre-existing IDs and hashes remain unchanged. Identical questions share their ID. Different ISO expected answers, geographical cues, country contexts and shared-flag definitions get an explicit `:iso` ID, so the scheduler cannot mistake one question for another. Existing stored attempts/schedules are never rewritten. The API defaults legacy preferences to Base and validates `countryCollection`. Each read/write still derives and scopes ownership on the server.

The country collection buttons reload only after background review saves finish. Base and ISO browser scores are intentionally separate; they are not fabricated into FSRS history. `REVIEW-DESIGN.md` describes the unchanged scheduling and atomic-save model.

## Extras-only focus (29 October 2026)

The ISO selector has a persistent **Extras only · 50** toggle. This is a filter over the existing ISO collection and uses the same storage and review IDs. It includes the 50 ISO IDs absent from Base, not “249 minus 200”: the sets overlap in 199 because Kosovo is Base-only. Other countries remain visible map context and available as neighbour answers, but cannot become focused prompts or manual targets. Turning the filter off restores the full ISO view without discarding any stored progress. A game reset still clears that game's entire country-collection progress, as explained in its reset dialog.

Journey totals, wrong counts and score summaries use the focused entries. The model retains all ISO answers/rounds so filtering cannot erase progress. Extras has 40 capital/centre areas/locations and 41 extended city locations (the additional major city is Hong Kong). The ten unavailable centre entries remain excluded under the same documented policy.

Review focus is an account preference and a validated query filter. Shared-flag cards carry geographic membership for their matching territories, so a French flag can be reviewed under French Guiana/South America or Réunion/Africa without creating a second schedule. Review definition hashes are unchanged. Water is excluded by Extras only, because it is a country focus.

Flags are local SVGs from https://github.com/lipis/flag-icons, under MIT. All 250 Base/ISO codes are bundled in `site/vendor/flags/`; the licence and dated content-hash manifest accompany them. Rendering does not depend on operating-system emoji support and reveals no country name in an unsolved image's accessible text.
