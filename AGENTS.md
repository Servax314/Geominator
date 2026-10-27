# Geominator maintenance

For user-visible changes, add a dated release at the top of `site/updates.js`, using the next integer version and the user's local date. Preserve published entries. Describe the resulting behavior in `changes` and useful collaborator context in `developerNotes`; keep implementation details out of the website's user-facing changes.

Run `node scripts/write-changelog.cjs` to regenerate `CHANGELOG.md` from that source. Refresh the cache versions in `site/index.html` for changed browser assets. Run the existing relevant checks before publishing through Sites, preserving this workspace site's identity and sharing.

Category definitions and membership live in `site/categories.js`. Keep the 200-entry country challenge and saved session IDs intact. Islands means no international land border, including boundaries with another country's sovereign overseas territory; landlocked means no open-sea coastline. Document classification corrections and sources.

Authored frontend assets now live in `site/`; `public/` and `dist/` are generated. Preserve the Sites starter integration and use its build helper. Review APIs must derive identity on the server and scope every database operation to that user. Attempt history and schedule changes must remain atomic and idempotent. Keep review IDs stable and consult REVIEW-DESIGN.md before changing their meaning. Run server, DOM review and built Worker/D1 checks for review changes. Never fabricate old local scores into dated review history.
