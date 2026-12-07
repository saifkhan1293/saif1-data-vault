# F1 Data Lens

Build SAIF1 — a Formula 1 data analysis platform. Dark, sleek, broadcast-grade.

WHAT IT IS

SAIF1 analyses real F1 race data and shows the working behind every number.

Independent project, not affiliated with Formula 1, the FIA or any team.

Do NOT generate or use any F1 logos, wordmarks, team badges or driver images.

CRITICAL CONSTRAINT

The frontend does ZERO analysis. It only displays data from JSON files produced

by a separate Python backend. Never calculate, average, or derive a statistic in

the frontend — display what the data gives you.

Until the API exists, use mock JSON matching the schema below. Put all mock data

in one clearly-named folder (e.g. src/mockData/) behind a single data-access

module, so swapping to a real API means changing one file. Every mock value must

be visibly labelled as sample data in the UI.

DATA SHAPE (one file per race session)

{

  "session": { year, event_name, round_number, session_type, location, country },

  "drivers": [ { driver:"VER", driver_number:"1", full_name:"Max Verstappen",

                 team:"Red Bull Racing", grid_position:1, finish_position:1,

                 status:"Finished" } ],

  "race_pace": { "representative_race_pace": [ { driver, policy,

                   median_lap_time_s, usable_laps } ], "green_flag_pace": [...] },

  "stints": [ { driver, stint_number, compound:"MEDIUM", start_lap, end_lap,

                stint_length, lap_times_s:[...] } ],

  "tyre_degradation": [ { driver, stint_number, slope_s_per_lap, usable_laps } ],

  "compound_performance": [ { compound, median_lap_time_s, usable_laps } ],

  "pit_stops": [ { driver, in_lap, compound_before, compound_after,

                   pit_lane_time_s } ],

  "position_changes": [ { driver, start_position, finish_position } ],

  "lap_exclusions": [ { driver, laps_recorded, policies: { all_usable_laps: {

      retained_laps, excluded_laps, excluded_by_reason: { deleted, pit_in,

      pit_out, inaccurate, red_flag, safety_car, virtual_safety_car,

      yellow_flag } } } } ],

  "track_conditions": [ { condition:"safety_car", start_lap, end_lap } ]

}

SCREENS FOR V1

1. Home — hero with the SAIF1 name, one-line pitch, a season selector, and a grid

   of race cards (round number, event name, country, date, winner). Cards reveal

   on scroll with a subtle stagger.

2. Race page — the main screen. Tabs or sections for:

   - Result: finishing order, grid vs finish with gain/loss indicators

   - Race pace: drivers ranked by median lap time, bar chart, gaps to fastest

   - Tyres: stint timeline per driver as horizontal compound-coloured bars

     (SOFT red, MEDIUM yellow, HARD white, INTERMEDIATE green, WET blue)

   - Strategy: pit stops on a lap timeline, with safety car and VSC periods

     shaded across it

   - Data quality: per-driver laps used vs excluded, broken down by reason

3. Driver page — one driver in one race: pace, stints, degradation, pit stops,

   and which of their laps were excluded and why.

4. Ask SAIF1 — the question interface, UI ONLY for now, backend not built.

   A text input, example questions as clickable chips, and a staged "thinking"

   animation showing steps like "reading race data → checking pit stops →

   verifying numbers". Show one clearly-labelled EXAMPLE answer demonstrating the

   answer layout. Mark it unmistakably as a mock-up, not a real answer.

THE SIGNATURE FEATURE — CITATION CHIPS

Every displayed number is inspectable. Clicking one opens a small panel showing

where it came from: how many laps were used, how many excluded, and the reason

breakdown. Build this as one reusable component used everywhere a number appears.

This is the product's whole point — make it feel good to use.

DESIGN SYSTEM

Colour (dark only, no light mode):

  background   #0B0B0D

  surface      #141417

  elevated     #1C1C21

  border       #2A2A30

  text primary #F5F5F7

  text muted   #A1A1AA

  accent red   #E10600

  accent glow  #FF1E00 (glows, hovers, active states only)

  positive     #00D67A     negative #FF4D4D

Use red sparingly — for the single most important element per screen, active

states, and key deltas. Data visualisations use team colours or neutral greys,

never red on red.

Typography:

  UI: Inter or Geist

  All numbers, lap times and tables: a monospace face (JetBrains Mono) with

  font-variant-numeric: tabular-nums. Non-negotiable — timing columns must align.

  Large display numbers: tight tracking, heavy weight.

Feel:

  Generous spacing, thin 1px borders, subtle inner glow on elevated cards.

  Sharp corners or small radii (4–6px), not pill shapes — this is a technical

  instrument, not a consumer app.

  A faint diagonal or carbon-weave texture on hero sections only, very low

  opacity.

ANIMATION (Framer Motion)

- Page transitions: fast fade + 8px rise, ~200ms

- Card grids: staggered reveal on scroll, 40ms apart

- Charts: draw in on mount, bars growing from zero

- Big numbers: count up to their value

- Position-change chart: animated line draw across laps

- Hover: subtle lift and red glow on the border

- Keep everything under 400ms. It should feel quick, not showy.

- Respect prefers-reduced-motion: disable all of it when set.

TECH

React + TypeScript + Tailwind + Framer Motion. Recharts or visx for charts.

Fully responsive — the tyre stint timeline and pit timeline must scroll

horizontally inside their own container on mobile, never breaking the page.

Accessible: keyboard navigable, visible focus rings, AA contrast on all text.

Start with the design system and the Race page. Get those right before building

the rest.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/abcf4297-a90c-471e-9e5e-e44b09a50639).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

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
