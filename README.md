# SAIF1

SAIF1 is a Formula 1 race-data site: a season archive, a page per session (result, race pace, tyres, strategy, weather, data quality), a driver report, and a head-to-head compare page with a progression chart and a track map. This repository is its frontend, built with React, TanStack Router and Query, Tailwind v4 and recharts.

Independent project. Not affiliated with Formula 1, the FIA or any team. It uses no F1 logos, wordmarks, team badges or driver images.

## The frontend does no analysis

Every number on the site is produced by a separate Python backend and served as JSON. This code fetches it and draws it. It does not average, rank, difference or otherwise derive a statistic, and it does not decide what a result means. Where a sentence is needed ("sustained rain was recorded", "these medians rest on few laps") the backend sends a machine-readable value and a small pure function here words it, without holding any threshold of its own. If the backend sends nothing, the page says nothing.

The payloads are specified in [docs/api_contract.md](docs/api_contract.md), a checked-in copy of the backend's contract. A test fails if the gap definition shown in the UI drifts from that copy.

## Two repositories

- **This repo** (`saif1-data-vault`): the frontend. It displays values.
- **[saif1](https://github.com/saifkhan1293/saif1)**: the data, the analysis and the API. How each number is produced is documented there.

## Running it

You need Node.js and a running SAIF1 API.

```sh
npm i
cp .env.example .env     # VITE_API_URL, default http://127.0.0.1:8000
npm run dev
```

Open `http://localhost:5173`. Vite binds IPv6 only here, so `http://127.0.0.1:5173` is refused. Use `localhost`.

Start the API from the `saif1` repo (`uvicorn saif1.api.app:app`). Without `VITE_API_URL` the app shows an error rather than sample data. There is no offline mode: `scripts/dev-api-stub.py` is an older stub that currently fails at startup against the fixtures (known, not fixed).

The home page 3D car needs `public/models/car.glb`, which is not in this repository because the source model's licence forbids redistribution (see `scripts/car/README.md`). Without it the home page fails to load and shows the "This page didn't load" error screen, because the model loader throws and nothing below the root catches it. The other pages (session, compare, driver, ask) do not use the model and load normally.

Other scripts: `npm run build` (type-check and build), `npm run lint`, `npm run format`.

## Deploying

```sh
npm run build
npx wrangler deploy
```

`.env` is yours and is gitignored; it points at a local API. `.env.production` is committed
and points at the live one, and Vite prefers it for `npm run build`, so a plain build is
already the right build -- do not pass `VITE_API_URL` by hand and do not edit `.env` before
deploying. Before this file existed, a build picked up whatever `.env` happened to say, and a
bundle asking every visitor's own machine for the data nearly shipped.

Cloudflare Workers serves `dist/`; there is no deploy from GitHub, so pushing a commit changes
nothing on the live site until the two commands above are run.

## Tests

```sh
npx vitest run
```

Currently 9 files and 99 tests. They are pure-function tests: the specs that decide what is drawn or worded (corners, weather, few-laps caveats, track map, gap definition, formatting, fixtures). No component is rendered in a test, and there is no CI in this repository, so nothing runs these automatically.

`src/fixtures/` holds captures of real API responses plus a few synthetic variants, each labelled as such in its test.

## Provenance and limits

- Circuit outlines are by ROY Jules; their licence cannot be verified. Evidence is in [docs/circuit-outline-provenance.md](docs/circuit-outline-provenance.md).
- Flags come from `flag-icons`. See [docs/flag-provenance.md](docs/flag-provenance.md).
- Corner numbers shown on the track map are third-party hand-made circuit data (MultiViewer), passed through by the backend, not official FIA data and not derived by SAIF1.
- Team and compound colours: [docs/compare-series-colours.md](docs/compare-series-colours.md).
- "Ask SAIF1" is a static layout preview. Nothing answers a question.

## License

The source code is MIT licensed. Two things in this repository are not.

`LICENSE` carries the MIT terms followed by an explicit scope section.
`src/data/circuit-outlines.ts` is excluded because its licence is genuinely
unknown — the repository the path data came from is no longer reachable, our
records said CC BY 4.0, the only surviving mirror says MIT, and neither can be
confirmed (`docs/circuit-outline-provenance.md` has the evidence; the footer
attributes the author and names no licence). `src/fixtures/` is excluded because
those payloads contain real F1 session data derived through FastF1, including
third-party MultiViewer corner numbers. Dependencies keep their own licences;
the flags are `flag-icons` (MIT) per `docs/flag-provenance.md`.

## Origin

The first version of this frontend was scaffolded with [Lovable](https://lovable.dev) from a written prompt. It has since been reworked around the real API and the specs and tests described above.
