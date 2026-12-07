# SAIF1 frontend: what is built

Everything below reads from the SAIF1 read API (`docs/api_contract.md`). The
frontend displays values from it and derives no statistics.

- [x] Dark broadcast-style design system and responsive shell
- [x] One data-access module over the API (`src/lib/api.ts`, `src/lib/data-access.ts`)
- [x] Home: season archive with circuit cards, and the 3D car stage (needs a local model file, see README)
- [x] Session page: result, race pace, tyres, strategy, weather, data quality
- [x] Source citation panels on displayed figures
- [x] Driver report per session
- [x] Compare page: two or three drivers, progression chart, ranking, track map with sectors and corner numbers
- [x] Server-supplied caveats shown, never suppressed (conditions, few usable laps)
- [x] Pure-function tests for the specs that decide wording and drawing
- [x] Independent-project disclaimer, outline and flag credits in the footer

Not built:

- "Ask SAIF1" is a static layout preview. Nothing answers a question.
- No component-level tests and no CI.
