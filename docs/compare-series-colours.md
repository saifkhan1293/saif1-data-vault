# Compare page: line colours, pit markers and compound chips

Display only. Every team and compound string is already persisted by the backend; the
frontend never derives a statistic from them. "Same team" comes from the API
(`pairs[].same_team`), never from comparing team strings in the client.

Source: `src/lib/team-colors.ts`, `compound-chip.tsx`, `progression-chart.tsx`.

## Where colour is allowed

| Colour      | Allowed                                                                               | Never                                                  |
| ----------- | ------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| Team livery | chart lines, pit-stop lines, shape-bounded swatches (legend bar, `SeriesCode` square) | running text, tags, badges, chips, borders elsewhere   |
| Compound    | the dot, the border and a faint tint of a chip                                        | running text, free-standing words, bars, timing values |

Names beside a swatch or inside a chip are always `--foreground` text. A scan of the
rendered compare page (844 text elements over three fixtures, HTML `color` and SVG
`fill`) found 0 elements whose text colour is a livery or compound colour.

## Team colours (15 strings)

Surface: the chart panel, `--surface` = oklch(0.19 0.008 285). Contrast is WCAG
relative-luminance ratio against it (graphical objects need 3:1).

| Team string     | Solo    | Dark    | Light   | Solo vs surface | Dark | Light |
| --------------- | ------- | ------- | ------- | --------------- | ---- | ----- |
| Red Bull Racing | #3b89ff | #146ce5 | #bed8ff | 5.47            | 3.77 | 12.68 |
| Ferrari         | #ee1016 | #d8000d | #ffc6be | 4.15            | 3.46 | 12.38 |
| Mercedes        | #00c2c7 | #008387 | #70ecf0 | 8.36            | 4.07 | 13.19 |
| McLaren         | #d68200 | #a36200 | #ffcb96 | 6.19            | 3.77 | 12.49 |
| Aston Martin    | #23ac6a | #008950 | #8befb2 | 6.35            | 4.15 | 13.29 |
| Alpine          | #f992c9 | #ac4c82 | #ffc1e0 | 8.80            | 3.60 | 12.25 |
| Williams        | #2fccfd | #007fa1 | #99e2ff | 9.85            | 4.01 | 12.92 |
| Haas F1 Team    | #909090 | #737373 | #d6d6d6 | 5.79            | 3.89 | 12.67 |
| Kick Sauber     | #84d04e | #468600 | #aaec81 | 9.74            | 4.11 | 13.22 |
| Alfa Romeo      | #d83f68 | #c82e5b | #ffc4cc | 4.24            | 3.51 | 12.33 |
| AlphaTauri      | #7380c8 | #616cb3 | #cad3ff | 4.97            | 3.80 | 12.59 |
| RB              | #7380c8 | #616cb3 | #cad3ff | 4.97            | 3.80 | 12.59 |
| Racing Bulls    | #7380c8 | #616cb3 | #cad3ff | 4.97            | 3.80 | 12.59 |
| Audi            | #aaaaaa | #737373 | #d6d6d6 | 7.96            | 3.89 | 12.67 |
| Cadillac        | #f5f5f5 | #737373 | #d6d6d6 | 16.94           | 3.89 | 12.67 |

These are a reading of each team's livery, not official brand values. Audi and Cadillac
are deliberately neutral because their liveries are unverified; they are not a claim
about the real cars. AlphaTauri, RB and Racing Bulls share one colour (one lineage).

Haas is grey, Ferrari scarlet and Alfa Romeo crimson. Brand red is never drawn on the
chart; it appears only in verdict text and icons elsewhere on the page.

**Unseen team string.** `NEUTRAL_FALLBACK` = solo #beb7a8, dark #787266, light #dad5cc,
a warm stone grey that no listed team uses. It never throws and never borrows another
team's colour. `liveryFor()` is the only lookup.

### Cross-team separation

Chosen by a search over every pair of lines that can share one chart in one season
(solo against solo, and a teammate shade against another team's solo), keeping each team
inside a recognisable hue/lightness band. OKLab distance x100 (ΔE; about 12 is clearly
different, 8 borderline).

- Floor: ΔE 8.2 normal vision, 4.8 under the worst of protan/deutan/tritan.
- Weakest pairs: Mercedes/Williams solo (8.2, CVD 5.4), Audi/Haas (8.5), Alfa Romeo/Ferrari
  (8.7), Haas pair-dark against Alfa Romeo solo (CVD 4.8), Alfa Romeo/Aston Martin (CVD 4.9).
- These are close in lightness-hue terms by nature of the liveries, so colour is never the
  only channel: end labels carry each driver code at the line end, pit stops carry the
  code, and the legend and card headers pair the swatch with the code.

## Same-team shade rule

When two picked drivers are teammates (from `pair.same_team`), the earlier-requested one
gets the team's **light** shade, the later one the **dark** shade. Everyone else gets
**solo**. Both must clear 3:1 against the surface and about 3.2:1 against each other,
which fixes the shades at roughly L 0.555 (dark) and L 0.875 (light) of the same hue.
A solo colour can sit anywhere in the band; a pair cannot, hence a separate solo.

| Team                           | Luminance ratio dark/light | ΔE normal | protan | deutan | tritan |
| ------------------------------ | -------------------------- | --------- | ------ | ------ | ------ |
| Red Bull Racing                | 3.36                       | 35        | 33     | 36     | 29     |
| Ferrari                        | 3.57                       | 36        | 42     | 32     | 32     |
| **Mercedes**                   | **3.24**                   | **32**    | **33** | **32** | **31** |
| McLaren                        | 3.31                       | 32        | 33     | 32     | 31     |
| Aston Martin                   | 3.20                       | 32        | 32     | 32     | 31     |
| Alpine                         | 3.40                       | 33        | 35     | 32     | 32     |
| Williams                       | 3.22                       | 32        | 31     | 32     | 30     |
| Haas F1 Team                   | 3.26                       | 32        | 32     | 32     | 32     |
| Kick Sauber                    | 3.22                       | 32        | 32     | 32     | 32     |
| Alfa Romeo                     | 3.51                       | 34        | 39     | 31     | 34     |
| AlphaTauri / RB / Racing Bulls | 3.31                       | 32        | 32     | 33     | 32     |
| Audi                           | 3.26                       | 32        | 32     | 32     | 32     |
| Cadillac                       | 3.26                       | 32        | 32     | 32     | 32     |

**Verdicts.** Mercedes passes: the pair separates by ΔE 31 or more in every vision
type, and by 3.24:1 in luminance, so it also separates in greyscale. Williams passes
(ΔE 30 or more). Haas passes, with the caveat that Haas is grey, so its pair reads as
silver against white-grey: separable at a glance, but it is a lightness pair rather than
a hue-faithful one. No team failed; nothing is shipped as a near-miss.

## Pit-stop markers

One dashed line per stop in the driver's line colour. Stops on the same lap fan out
sideways by `clamp(pxPerLap x 0.45, 2.5, 4)` px in slot order, so none hides another. Each
stop carries its driver code in foreground text (with a surface-coloured halo) in a row
reserved for that driver above the plot, rows running top-down with slot so a line never
crosses another driver's label. Checked at 1280 and 390 px, including three drivers
stopping on one lap (2024 R1 BOT, GAS, HAM). End labels are pushed up off the x-axis
ticks when their stack would run below the plot.

## Compound chips

Chips only, never free text. The colour is the dot, a border mixed 55% with `--border`,
and an 11% tint; the name is `--foreground`. Chips are placed in the strategy columns
(stint rows and pit rows) with the timing value right-aligned at the far end of the
row, never touching the chip, and never beside a status badge.

| Compound                               | Token           | Dot         | Dot vs surface |
| -------------------------------------- | --------------- | ----------- | -------------- |
| SOFT                                   | `--tyre-soft`   | #ea3037     | 4.37           |
| MEDIUM                                 | `--tyre-medium` | #f4cf00     | 12.11          |
| HARD                                   | `--tyre-hard`   | #e0e1e6     | 14.13          |
| INTERMEDIATE                           | `--tyre-inter`  | #1cb657     | 6.90           |
| WET                                    | `--tyre-wet`    | #2389e2     | 5.08           |
| UNRECOGNIZED (and any unlisted string) | none            | hollow ring | n/a            |

UNRECOGNIZED uses a dashed grey border, a hollow ring dot, no tint and muted text, so it
can never be mistaken for a compound. Checked against real data: 2025 R13 ALO vs HUL renders it four times (a stint row and a pit row each), at 1280 and 390 px, on two different liveries. It stays dashed grey with a hollow ring, unlike every real compound's solid dot and tint.

## One source for team colour

`src/lib/team-colors.ts` is the only team-colour map in the app. The race-table stripe
reads `getTeamColor(team)`, which returns the team's **solo** shade (a shape-bounded
swatch, never text). The old separate map is deleted: it had 10 entries, keyed "Haas"
rather than the API's "Haas F1 Team", so every Haas stripe had been the grey fallback.
All 15 strings are now covered. Derive any other treatment from this file; do not add a
second list. Team colour is presentation, never API data.
