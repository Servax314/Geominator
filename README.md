# Geominator

A static world-map country challenge: click a country and type its name. An elapsed timer begins on the first guess or uncover; there is no time limit or life limit. It contains 200 entries: 193 UN members, Palestine, Vatican City, Kosovo, Taiwan, Cook Islands, Niue, and Western Sahara. Dependent territories appear as geographic context, not challenge entries.

Serve `dist/` with any static HTTP server. D3 is vendored locally. Browser progress is stored locally under `geominator-countries-v1`; no account or database is needed.

## Files

- `dist/index.html`: game interface and metadata
- `dist/style.css`: responsive layout
- `dist/app.js`: repeating map, answer checking, progress, keyboard focus, and optional browser WebMCP tools
- `dist/session.js`: session persistence, unique wrong-country history, and elapsed-time lifecycle
- `dist/countries.json`: geometry and the country answer catalog

The country metadata is separate from the game logic so future challenge modes can reuse it. Capitals are intentionally not implemented yet.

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
