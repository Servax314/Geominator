# Review model

A fact and a challenge have separate identities. Schedules belong to **a signed-in user and one challenge**, not to a category, collection, device, or browser session.

| Fact | Challenge | Review ID example |
| --- | --- | --- |
| France | Identify on a bordered map | `r1:country-map:country:FRA` |
| France | Recognise its isolated shape | `r1:country-shape:country:FRA` |
| France | Recall its neighbours and coastal waters | `r1:neighbors:country:FRA` |
| French flag | Identify with map cues | `r1:flag-map:flag:FRA` |
| French flag | Identify without map cues | `r1:flag-country:flag:FRA` |
| Paris | Name from its map location | `r1:city-map:city:FRA:0` |
| Paris | Recall its country | `r1:city-country:city:FRA:0` |
| Paris | Place its location | `r1:city-location:city:FRA:0` |
| French capital set | Recall the unordered set from the country name | `r1:capital-set:country:FRA` |

The original map Capitals game asks for all listed capitals of a country together; it has its own `capital-map-set` challenge. `city-set` asks for the extended named-city set. These are different questions from an individual city or from the capitals-only set. A city that appears in both collections keeps the same individual review IDs.

Typing and Self-check are two ways to assess the same challenge. Map/no-map cues are different challenges. Filtering does not create a new schedule.

Country/state codes and Natural Earth city IDs are retained. Capital IDs are frozen in `site/review-identities.json`, independent of metadata array order. Add an explicit permanent ID for a new capital; do not reuse an unrelated city's ID. If an existing major city becomes a capital, retain its existing permanent city ID. If the expected answer set or challenge meaning changes, deliberately increment its review-definition version rather than silently moving existing learning state. Attempt evidence also records the definition hash and expected names.

## Account and database boundary

Sites dispatch owns sign-in and supplies authenticated request identity. `/signin-with-chatgpt` and `/signout-with-chatgpt` are normal top-level links; no custom credentials or browser-provided user ID is accepted.

Each database operation requires a server-derived user ID. Every read, insert, conflict check, history cursor and schedule lookup is scoped to it. API responses are private/no-store. Writes require same-origin JSON and reject cross-site origins. Bodies are bounded to 64 KiB.

`review_attempts` is append-only history: identity, item, server timestamp, recalled outcome, hint/reveal flags, rating, play style, raw answers/location/duration, definition snapshot, FSRS log and before/after memory state. `review_states` stores the latest FSRS card and due date, plus an optimistic version. `review_preferences` stores the account's review selections.

A random attempt UUID is reused for a failed/uncertain network submission. Its payload hash must match on retry. D1 executes the conditional history insertion and schedule upsert in one transactional batch. A stale version creates neither history nor a schedule update. A repeated UUID returns the original acknowledgement and cannot advance the schedule twice. Different payloads with the same UUID are rejected.

All time used for scheduling is server time. A second device fetches the current schedule and version. Concurrent stale submissions receive a refresh conflict; offline merging is intentionally absent.

## Scheduling and grading

Use pinned `ts-fsrs` 5.4.2 with untouched defaults, including the default short-term learning steps. All four FSRS ratings are submitted; the server derives ratings from recall evidence. Personal parameter fitting is not implemented.

- Incorrect, incomplete, hinted, or typed-uncovered answer: Again. A failed guess keeps the question open; its evidence remains a failure even if a later guess succeeds. Successful recall after an error is not mislabelled Hard.
- Correct without hints or failed guesses: Easy for a fast response, Good for a steady response, Hard after hesitation. The product time budget is 6 seconds per expected typed answer plus 0.1 second per letter, or 10 seconds for placement. Easy is within that budget; Hard is above three times it. Hidden-tab time is excluded. These are initial application heuristics, not FSRS formulas or fitted personal parameters. Missing legacy timing remains Good.
- Opening a pronunciation source during a question is recorded as a hint. A hint always forces Again; the separate recalled flag can still record a correct aided response.
- Self-check first reveals without grading, then asks Pass/Fail. Its clock stops at Reveal, so inspection time does not distort the rating. Pass uses the time bands above with a 5-second Easy budget; Fail is Again. Hints opened before revealing remain recorded. Free practice uses the same Reveal/Pass/Fail flow and its existing local classification correction.
- Typed scheduled reviews accept canonical English names, ignoring case, accents and punctuation. Conservative Damerau-Levenshtein typos are accepted (one edit for 5–8 letters; two for longer names). Known alternative spellings and exact names of another real answer are rejected. Four-letter names allow an adjacent letter swap; other short-name errors require an exact match. This policy is specific to scheduled reviews; existing free-practice alias handling is retained.
- Placement reviews use a visible 100 km correctness tolerance, with time-based ratings for first-pass success; exact distance is retained. Normal practice keeps its existing distance score.

New sessions offer 20 items at a time, without imposing a daily cap. New items are interleaved across eligible challenge types and spread across countries before sibling facts are repeated. Due items are ordered by their server due time. Country filters use union within a selected group and intersection across continent/category groups. Water has no artificial country/continent membership and is excluded by active country filters.

## Initial release scope

Review today is the account-backed learning workflow. Existing free practice and old scores remain device-local; old completion totals are not invented into review attempts or assigned fabricated review dates. Users start/enrol new review items explicitly. Results render immediately, and online users may advance while saves run in the background. A bounded in-memory queue retains immutable payloads and attempt IDs, and serialises writes. A known failure or offline connection pauses advancement; the user can retry uncertain submissions without double scheduling. A browser warning protects unsaved work on navigation; it is not a persistent offline queue. Keep the page open until all saves are acknowledged. Later acknowledgements cannot repaint another question. New sessions and preference changes wait for pending review saves; no conflict merge is implemented.

History can be paged without losing attempts that share a timestamp. Resetting a free-practice game does not erase learning history or schedules.

## Self-check corrections

A change of Pass/Fail appends an audit attempt containing `correctionOf`, pointing to the original review UUID. It recomputes FSRS from that review's immutable `before_json` at the original recall time, rather than treating the change as another repetition. The current schedule receives a new optimistic version; evidence keeps the original duration while its aggregate contribution is zero. History shows the original decision and every correction. Only the latest review can be corrected; a subsequent actual review or a stale device version rejects the correction. Every source/history/state read and conditional write is scoped to the authenticated owner, and correction retries are payload-hashed and idempotent.

Review collection preferences now use `collections: ['capitals', 'extended']` or null for all. A legacy `collection` string is accepted and normalised. Extended is a superset; choosing both creates a union with no duplicate item IDs. Game selections are independent and multi-select.

Country collections are an independent filter (`countryCollection: base | iso`), defaulting legacy preferences to Base. Membership is stored outside definition hashes. Unchanged questions share IDs across both collections; changed ISO cues/answers use separate IDs. All 3597 original IDs and definition hashes are preserved. See [COUNTRY-COLLECTIONS.md](COUNTRY-COLLECTIONS.md).
