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

Use pinned `ts-fsrs` 5.4.2 with untouched defaults, including the default short-term learning steps. Only Again and Good are submitted. Personal parameter fitting is not implemented.

- Incorrect, incomplete, or revealed answer: Again.
- Correct without hints: Good.
- Opening a pronunciation source during a question is recorded as a hint. A hint always forces Again; the separate recalled flag can still record a correct aided response.
- Self-check records the user's explicit assessment.
- Typed scheduled reviews accept canonical English names, ignoring case, accents and punctuation. Conservative Damerau-Levenshtein typos are accepted (one edit for 5–8 letters; two for longer names). Known alternative spellings and exact names of another real answer are rejected. Four-letter names allow an adjacent letter swap; other short-name errors require an exact match. This policy is specific to scheduled reviews; existing free-practice alias handling is retained.
- Placement reviews use a visible 100 km tolerance for Good, otherwise Again; exact distance is retained. Normal practice keeps its existing distance score.

New sessions offer 20 items at a time, without imposing a daily cap. New items are interleaved across eligible challenge types and spread across countries before sibling facts are repeated. Due items are ordered by their server due time. Country filters use union within a selected group and intersection across continent/category groups. Water has no artificial country/continent membership and is excluded by active country filters.

## Initial release scope

Review today is the account-backed learning workflow. Existing free practice and old scores remain device-local; old completion totals are not invented into review attempts or assigned fabricated review dates. Users start/enrol new review items explicitly. A review cannot advance while a save is unconfirmed. An in-page pending retry is retained only in memory; there is no persistent offline queue, background offline review, or conflict merge.

History can be paged without losing attempts that share a timestamp. Resetting a free-practice game does not erase learning history or schedules.
