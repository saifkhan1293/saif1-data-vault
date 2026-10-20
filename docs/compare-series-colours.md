# Compare page: line colours, pit markers and compound chips

Display only. Every team and compound string is already persisted by the backend; the
frontend never derives a statistic from them. "Same team" comes from the API
(`pairs[].same_team`), never from comparing team strings in the client.

**Metric: every ΔE figure in this document is OKLab x 100.** (About 12 is clearly
different, 8 borderline.) No other colour-difference scale is used here.

Source: `src/lib/team-colors.ts` (the only team-colour map in the app),
`compare/compound-name.tsx`, `compare/progression-chart.tsx`.

## Where colour is allowed

| Colour      | Allowed                                                                                                  | Never                                                |
| ----------- | -------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| Team colour | chart lines, pit-stop lines, shape-bounded swatches (legend bar, `SeriesCode` square, race-table stripe) | running text, tags, badges, chips, borders elsewhere |
| Compound    | the compound's own name in the stint and pit rows (user decision, replacing the earlier pill)            | other words, bars, timing values                     |

Names beside a swatch or inside a chip are always `--foreground` text.

## Official reference and drawn value

Each team has two values. **official** is the reference identity, supplied by the user,
and is never drawn. **solo / dark / light** is what is drawn. The drawn value keeps the
official hue (within a few degrees), raises lightness until it clears 3:1 against the
chart surface (`--surface` = oklch(0.19 0.008 285) = #131317), and where two teams would
collide is spread by lightness and chroma. Both are recorded so the relationship stays
auditable: do not "correct" a drawn value back to its official hex.

Contrast is the WCAG relative-luminance ratio against the surface.

| Team string     | Official | Official vs surface | Solo    | vs surface | Dark    | vs surface | Light   | vs surface |
| --------------- | -------- | ------------------- | ------- | ---------- | ------- | ---------- | ------- | ---------- |
| Red Bull Racing | #3671c6  | 3.81                | #6086d0 | 5.09       | #4d71b9 | 3.84       | #c1d7ff | 12.66      |
| Ferrari         | #e80020  | 3.92                | #e72531 | 4.15       | #d70223 | 3.46       | #ffc6c0 | 12.37      |
| Mercedes        | #27f4d2  | 13.16               | #04eabe | 11.88      | #00876c | 4.11       | #62f3cc | 13.38      |
| McLaren         | #ff8000  | 7.34                | #ef8c32 | 7.44       | #ab5b00 | 3.73       | #ffc9a2 | 12.46      |
| Aston Martin    | #00665e  | 2.69                | #3c9f9a | 5.83       | #16847f | 4.07       | #98e7e1 | 13.06      |
| Alpine          | #0090ff  | 5.66                | #59b2fe | 8.08       | #1177c0 | 3.91       | #b4dbff | 12.75      |
| Williams        | #041e42  | 1.12                | #a0bff2 | 9.88       | #5774a2 | 3.88       | #bfd7ff | 12.67      |
| Haas F1 Team    | #e6002b  | 3.87                | #bbbbbb | 9.64       | #737373 | 3.89       | #d6d6d6 | 12.67      |
| Kick Sauber     | #00e701  | 10.94               | #5ad551 | 9.75       | #078c00 | 4.19       | #8ef285 | 13.38      |
| Alfa Romeo      | #981e32  | 2.26                | #ba4057 | 3.50       | #bc4258 | 3.58       | #ffc4c9 | 12.34      |
| AlphaTauri      | #1e5bc6  | 2.96                | #6595ff | 6.40       | #3f6bd5 | 3.78       | #c2d6ff | 12.65      |
| RB              | #6692ff  | 6.27                | #7893fa | 6.48       | #5369cc | 3.76       | #c7d5ff | 12.61      |
| Racing Bulls    | #6692ff  | 6.27                | #7893fa | 6.48       | #5369cc | 3.76       | #c7d5ff | 12.61      |
| Audi            | #c8ced4  | 11.65               | #a4a4a4 | 7.45       | #737373 | 3.89       | #d6d6d6 | 12.67      |
| Cadillac        | #ffffff  | 18.48               | #f5f5f5 | 16.94      | #737373 | 3.89       | #d6d6d6 | 12.67      |

Keys are the persisted strings. The supplied list said "Red Bull" and "Haas" and had no
"RB"; the keys here are "Red Bull Racing" and "Haas F1 Team", and RB (2024) takes the
Racing Bulls colour.

Deliberate departures from a plain hue-preserving lift:

- **Haas is drawn grey, not its official red (#e6002b).** Official Haas and Ferrari
  (#e80020) are both red (ΔE 0.9, effectively the same colour), and both sit near the brand and status reds used
  elsewhere on the page. Ferrari keeps its red. Haas moves to silver grey (it has carried
  grey too). Haas's official red is recorded but not drawn.
- **Cadillac #ffffff is drawn #f5f5f5**, so a line never reads as UI chrome. Audi's
  official #c8ced4 is near-neutral and is drawn as a mid grey (#a4a4a4) so the 2026 greys
  (Haas, Audi, Cadillac) differ by lightness.
- **Williams (#041e42, 1.12:1) is drawn as a pale blue** (#a0bff2, hue 260): it is
  effectively invisible on the surface otherwise. It reads as light blue, not as navy.
- Aston Martin, Alfa Romeo and AlphaTauri are lifted until they clear 3:1.

An unseen team string gets `NEUTRAL_FALLBACK` = solo #beb7a8, dark #787266, light
#dad5cc, a warm stone grey no listed team uses. It never throws and never borrows a team
colour. `liveryFor()` is the only lookup; `getTeamColor()` returns the solo shade.

## Cross-team separation (every pair)

Cells are
solo against solo; a dot marks two teams that never share a season, so they can never be
drawn together. Teammate shades against other teams' solos are summarised below the
matrices.

### Normal vision

|               | Red Bull | Ferrari | Mercedes | McLaren | Aston | Alpine | Williams | Haas | Sauber | Alfa | AlphaT | RB   | Rac.Bulls | Audi | Cadillac |
| ------------- | -------- | ------- | -------- | ------- | ----- | ------ | -------- | ---- | ------ | ---- | ------ | ---- | --------- | ---- | -------- |
| **Red Bull**  |          | 30.7    | 29.2     | 29.0    | 12.9  | 12.4   | 18.1     | 20.7 | 32.3   | 24.0 | 7.6    | 7.7  | 7.7       | 15.4 | 36.7     |
| **Ferrari**   | 30.7     |         | 43.9     | 18.4    | 31.7  | 37.0   | 34.4     | 29.7 | 40.7   | 9.2  | 35.1   | 33.3 | 33.3      | 25.5 | 43.5     |
| **Mercedes**  | 29.2     | 43.9    |          | 28.5    | 20.6  | 20.6   | 18.0     | 16.6 | 11.9   | 42.3 | 27.8   | 28.0 | 28.0      | 19.7 | 21.0     |
| **McLaren**   | 29.0     | 18.4    | 28.5     |         | 24.3  | 29.4   | 24.1     | 16.7 | 24.8   | 21.7 | 31.5   | 30.0 | 30.0      | 15.6 | 28.5     |
| **Aston**     | 12.9     | 31.7    | 20.6     | 24.3    |       | 15.2   | 18.4     | 17.4 | 20.6   | 26.6 | 17.1   | 17.3 | 17.3      | 11.9 | 33.8     |
| **Alpine**    | 12.4     | 37.0    | 20.6     | 29.4    | 15.2  |        | 8.8      | 15.0 | 27.8   | 32.6 | 7.6    | 8.1  | 8.1       | 14.1 | 26.9     |
| **Williams**  | 18.1     | 34.4    | 18.0     | 24.1    | 18.4  | 8.8    |          | 8.0  | 25.3   | 32.2 | 14.4   | 13.5 | 13.5      | 11.3 | 18.8     |
| **Haas**      | 20.7     | 29.7    | 16.6     | 16.7    | 17.4  | 15.0   | 8.0      |      | 20.5   | 28.9 | 19.7   | 18.6 | 18.6      | 7.3  | 17.7     |
| **Sauber**    | 32.3     | 40.7    | 11.9     | 24.8    | 20.6  | 27.8   | 25.3     | 20.5 |        | ·    | ·      | 33.6 | 33.6      | ·    | ·        |
| **Alfa**      | 24.0     | 9.2     | 42.3     | 21.7    | 26.6  | 32.6   | 32.2     | 28.9 | ·      |      | 29.4   | ·    | ·         | ·    | ·        |
| **AlphaT**    | 7.6      | 35.1    | 27.8     | 31.5    | 17.1  | 7.6    | 14.4     | 19.7 | ·      | 29.4 |        | ·    | ·         | ·    | ·        |
| **RB**        | 7.7      | 33.3    | 28.0     | 30.0    | 17.3  | 8.1    | 13.5     | 18.6 | 33.6   | ·    | ·      |      | ·         | ·    | ·        |
| **Rac.Bulls** | 7.7      | 33.3    | 28.0     | 30.0    | 17.3  | 8.1    | 13.5     | 18.6 | 33.6   | ·    | ·      | ·    |           | 15.8 | 32.0     |
| **Audi**      | 15.4     | 25.5    | 19.7     | 15.6    | 11.9  | 14.1   | 11.3     | 7.3  | ·      | ·    | ·      | ·    | 15.8      |      | 25.0     |
| **Cadillac**  | 36.7     | 43.5    | 21.0     | 28.5    | 33.8  | 26.9   | 18.8     | 17.7 | ·      | ·    | ·      | ·    | 32.0      | 25.0 |          |

### Worst of protan, deutan, tritan

|               | Red Bull | Ferrari | Mercedes | McLaren | Aston | Alpine | Williams | Haas | Sauber | Alfa | AlphaT | RB   | Rac.Bulls | Audi | Cadillac |
| ------------- | -------- | ------- | -------- | ------- | ----- | ------ | -------- | ---- | ------ | ---- | ------ | ---- | --------- | ---- | -------- |
| **Red Bull**  |          | 23.5    | 24.1     | 24.2    | 4.2   | 11.5   | 17.7     | 18.8 | 16.7   | 18.0 | 6.8    | 6.5  | 6.5       | 13.7 | 34.6     |
| **Ferrari**   | 23.5     |         | 23.9     | 13.0    | 13.7  | 27.0   | 26.1     | 20.9 | 16.3   | 5.9  | 28.6   | 27.6 | 27.6      | 15.3 | 37.1     |
| **Mercedes**  | 24.1     | 23.9    |          | 15.6    | 19.4  | 11.2   | 10.0     | 4.1  | 8.0    | 27.4 | 17.7   | 18.2 | 18.2      | 11.3 | 9.4      |
| **McLaren**   | 24.2     | 13.0    | 15.6     |         | 13.2  | 26.1   | 22.4     | 14.7 | 4.2    | 17.7 | 28.0   | 27.1 | 27.1      | 13.7 | 26.5     |
| **Aston**     | 4.2      | 13.7    | 19.4     | 13.2    |       | 10.2   | 15.6     | 11.5 | 13.1   | 10.7 | 4.9    | 5.1  | 5.1       | 4.3  | 29.3     |
| **Alpine**    | 11.5     | 27.0    | 11.2     | 26.1    | 10.2  |        | 5.9      | 11.6 | 5.4    | 24.8 | 6.5    | 5.8  | 5.8       | 12.7 | 22.8     |
| **Williams**  | 17.7     | 26.1    | 10.0     | 22.4    | 15.6  | 5.9    |          | 6.8  | 6.7    | 26.6 | 12.4   | 12.0 | 12.0      | 10.2 | 17.2     |
| **Haas**      | 18.8     | 20.9    | 4.1      | 14.7    | 11.5  | 11.6   | 6.8      |      | 11.6   | 23.7 | 16.1   | 15.0 | 15.0      | 7.3  | 17.7     |
| **Sauber**    | 16.7     | 16.3    | 8.0      | 4.2     | 13.1  | 5.4    | 6.7      | 11.6 |        | ·    | ·      | 11.2 | 11.2      | ·    | ·        |
| **Alfa**      | 18.0     | 5.9     | 27.4     | 17.7    | 10.7  | 24.8   | 26.6     | 23.7 | ·      |      | 24.5   | ·    | ·         | ·    | ·        |
| **AlphaT**    | 6.8      | 28.6    | 17.7     | 28.0    | 4.9   | 6.5    | 12.4     | 16.1 | ·      | 24.5 |        | ·    | ·         | ·    | ·        |
| **RB**        | 6.5      | 27.6    | 18.2     | 27.1    | 5.1   | 5.8    | 12.0     | 15.0 | 11.2   | ·    | ·      |      | ·         | ·    | ·        |
| **Rac.Bulls** | 6.5      | 27.6    | 18.2     | 27.1    | 5.1   | 5.8    | 12.0     | 15.0 | 11.2   | ·    | ·      | ·    |           | 10.8 | 30.4     |
| **Audi**      | 13.7     | 15.3    | 11.3     | 13.7    | 4.3   | 12.7   | 10.2     | 7.3  | ·      | ·    | ·      | ·    | 10.8      |      | 25.0     |
| **Cadillac**  | 34.6     | 37.1    | 9.4      | 26.5    | 29.3  | 22.8   | 17.2     | 17.7 | ·      | ·    | ·      | ·    | 30.4      | 25.0 |          |

### Floors

- Solo against solo: **ΔE 7.3** normal, **4.1** under the worst CVD type.
- A teammate shade against another team's solo: **ΔE 7.7** normal, **4.2** CVD.
- Weakest solo pairs:

- Haas F1 Team / Audi: dE 7.3 normal, 7.3 under the worst CVD type
- Mercedes / Haas F1 Team: dE 16.6 normal, 4.1 under the worst CVD type
- Red Bull Racing / Aston Martin: dE 12.9 normal, 4.2 under the worst CVD type
- Alpine / AlphaTauri: dE 7.6 normal, 6.5 under the worst CVD type
- Red Bull Racing / AlphaTauri: dE 7.6 normal, 6.8 under the worst CVD type
- McLaren / Kick Sauber: dE 24.8 normal, 4.2 under the worst CVD type
- Red Bull Racing / RB: dE 7.7 normal, 6.5 under the worst CVD type
- Red Bull Racing / Racing Bulls: dE 7.7 normal, 6.5 under the worst CVD type

Worst case for each team's shades against any other team that shares a season:

| Shade                 | Against         | ΔE normal | ΔE worst CVD |
| --------------------- | --------------- | --------- | ------------ |
| Red Bull Racing light | Williams        | 7.7       | 7.2          |
| Ferrari dark          | Alfa Romeo      | 7.8       | 6.5          |
| Mercedes dark         | Alfa Romeo      | 26.0      | 4.3          |
| McLaren light         | Mercedes        | 21.1      | 4.4          |
| Aston Martin light    | Mercedes        | 9.9       | 4.7          |
| Alpine dark           | Red Bull Racing | 8.0       | 4.3          |
| Williams dark         | Red Bull Racing | 8.0       | 7.2          |
| Haas F1 Team light    | Mercedes        | 16.6      | 4.2          |
| Kick Sauber light     | Mercedes        | 9.7       | 5.5          |
| Alfa Romeo light      | Mercedes        | 22.9      | 4.8          |
| AlphaTauri light      | Williams        | 7.8       | 7.2          |
| RB light              | Williams        | 7.9       | 6.9          |
| Racing Bulls light    | Williams        | 7.9       | 6.9          |
| Audi light            | Mercedes        | 16.6      | 4.2          |
| Cadillac light        | Mercedes        | 16.6      | 4.2          |

This is lower than the previous palette's floor (8.2 normal, 4.8 CVD), on the same scale.
The official blues (Red Bull, Alpine, Williams, AlphaTauri, Racing Bulls) all sit within
14 degrees of hue, so only lightness and a little chroma can separate them. The floor was
accepted and faithfulness to the official colours is kept: relaxing the blues would
improve only the 7.3-7.7 normal-vision pairs. The weakest CVD pairs (Mercedes/Haas 4.1,
Red Bull/Aston Martin 4.2, McLaren/Kick Sauber 4.2) are cross-hue confusions
(teal/grey, blue/green, orange/green) that collapse under protan and deutan whatever
the blues do.

### Rule: identification never rests on colour

**Cross-team identification does not rest on colour.** The end labels, the pit-stop
labels, the legend and the card headers must all keep carrying the driver code. This is
a rule, not a mitigation: those channels are what make this palette acceptable. Anyone
removing or hiding one of them is removing that, and any change that would leave a line
identified by colour alone must go back to the advisor first.

## Same-team shade rule

When two picked drivers are teammates (from `pair.same_team`), the earlier-requested one
gets the team's **light** shade, the later one the **dark** shade. Everyone else gets
**solo**. Both clear 3:1 against the surface and at least 3.2:1 against each other, which
fixes the shades at roughly L 0.555 (dark) and L 0.875 (light) of the same hue.

| Team            | Luminance ratio dark/light | ΔE normal | protan | deutan | tritan |
| --------------- | -------------------------- | --------- | ------ | ------ | ------ |
| Red Bull Racing | 3.30                       | 33        | 32     | 33     | 33     |
| Ferrari         | 3.57                       | 36        | 42     | 32     | 32     |
| Mercedes        | 3.25                       | 32        | 33     | 32     | 31     |
| McLaren         | 3.34                       | 32        | 35     | 32     | 31     |
| Aston Martin    | 3.21                       | 32        | 32     | 32     | 31     |
| Alpine          | 3.26                       | 33        | 31     | 34     | 30     |
| Williams        | 3.27                       | 32        | 32     | 32     | 32     |
| Haas F1 Team    | 3.26                       | 32        | 32     | 32     | 32     |
| Kick Sauber     | 3.20                       | 32        | 32     | 32     | 32     |
| Alfa Romeo      | 3.45                       | 33        | 37     | 31     | 33     |
| AlphaTauri      | 3.35                       | 34        | 33     | 35     | 31     |
| RB              | 3.36                       | 33        | 33     | 35     | 33     |
| Racing Bulls    | 3.36                       | 33        | 33     | 35     | 33     |
| Audi            | 3.26                       | 32        | 32     | 32     | 32     |
| Cadillac        | 3.26                       | 32        | 32     | 32     | 32     |

**Verdicts.** Every team passes: lowest ΔE 30 and lowest luminance ratio 3.20:1.
Mercedes passes (3.25:1, ΔE 31 or more in every vision type), Williams passes (3.27:1,
ΔE 32 in every type) and Haas passes (3.26:1, ΔE 32 in every type; a grey lightness pair,
not a hue pair).

## Pit-stop markers

One dashed line per stop in the driver's line colour. Stops on the same lap fan out
sideways by `clamp(pxPerLap x 0.45, 2.5, 4)` px in slot order, so none hides another. Each
stop carries its driver code in foreground text (with a surface-coloured halo) in a row
reserved for that driver above the plot, rows running top-down with slot so a line never
crosses another driver's label. Checked at 1280 and 390 px, including three drivers
stopping on one lap (2024 R1 BOT, GAS, HAM). End labels are pushed up off the x-axis
ticks when their stack would run below the plot.

## Compound names

The user chose plain coloured names over pills: the compound's name is set in the
compound's colour, with no box, border, tint or dot. This supersedes the earlier
"chips only, never text" rule for compounds (team colour is unchanged: never text).
The name always spells the compound, so colour is never the only signal. Colour is
floored at lightness 0.68 so each reads at 4.5:1 or better on the panel (measured below). The timing
value stays right-aligned at the far end of the row.

| Compound                               | Token           | Colour                              | Name vs surface |
| -------------------------------------- | --------------- | ----------------------------------- | --------------- |
| SOFT                                   | `--tyre-soft`   | lifted to L 0.68                    | 5.83            |
| MEDIUM                                 | `--tyre-medium` | #f4cf00                             | 12.11           |
| HARD                                   | `--tyre-hard`   | #e0e1e6                             | 14.13           |
| INTERMEDIATE                           | `--tyre-inter`  | #1cb657                             | 6.90            |
| WET                                    | `--tyre-wet`    | lifted to L 0.68                    | 6.42            |
| UNRECOGNIZED (and any unlisted string) | none            | dim italic grey, no compound colour | 6.90            |

Three compound colours also mean something else on the page (soft near brand and status
red, medium the caution amber, intermediate the timing/status green); the name makes
the meaning unambiguous. UNRECOGNIZED is italic grey so it cannot be read as a
compound; checked on 2025 R13 ALO vs HUL (stint and pit rows) at 1280 px.

### Tyre colour on the race page

The race page's pit-stop timeline draws each pit-entry line in the colour of the tyre
fitted at that stop (`compound_after`), a line shape, not text. A stop with no recorded
out-lap or an unrecognised compound gets a neutral grey line. The line carries a
hairline of background colour so a yellow MEDIUM line stays visible on the caution band.
The stint bars (Tyres tab) are filled with the compound colour, with the bar's label in
the page background colour; both tabs show a compound key.

Unlike the compare page, the race page also carries timing and status colours, and the
tokens are close (tyre-inter oklch(0.68 0.18 150) against timing-personal-best
oklch(0.80 0.19 152); tyre-soft against the brand and status reds). Why that is safe,
checked by counting visible elements per tab on 2025 R13 and 2024 R1:

| Tab          | Tyre-coloured | Timing-coloured | Status badges       |
| ------------ | ------------- | --------------- | ------------------- |
| Result       | 0             | 0               | 20 (classification) |
| Race pace    | 0             | 0               | 0                   |
| Tyres        | 51            | 0               | 0                   |
| Strategy     | 31            | 0               | 0                   |
| Data quality | 0             | 0               | 0                   |

The tabs are mutually exclusive, so tyre colour, timing colour and classification
badges are never in the same row or visual group. Two things sit near each other and
are accepted: the hero's fastest-lap time (purple, above the tab bar) is on screen with
the tab content but separated by the whole header; and a pit marker's label is a pit-lane
time next to the coloured line, but that time is plain foreground text (a pit-lane time
is never timing-coloured) and the line is a 2 px shape. If a tyre colour is ever put in
the Result or Race pace tab, or a timing or status badge in the Tyres or Strategy tab,
use the pill treatment there instead.

### Session conditions readout above the tabs (re-run with it present)

The race page shows a session-conditions panel above the tab bar on Result, Race pace,
Tyres and Strategy, and not on Data quality (which is ingestion accounting). Because it
is persistent it is in frame with every tab at once, so the per-tab count above was
re-run with it present (2025 R13).

**The panel carries restrained colour (user decision, replacing an earlier colourless
version the advisor had recommended).** The accents, all `--wx-*` tokens in styles.css:
the page's own racing red for the left rule only (oklch(0.57 0.225 29)), a colour-coded
two-tone weather glyph (dry = warm sun oklch(0.84 0.15 80); mixed = cool cloud
oklch(0.8 0.03 250) with the sun; wet = the cloud with blue rain oklch(0.74 0.13 245)), a cool tint for air oklch(0.82 0.06 240), orange
for track oklch(0.8 0.14 62) and cyan for humidity oklch(0.8 0.08 200). Value contrast
against the panel surface oklch(0.19 0.008 285): air 10.68:1, track 9.59:1, humidity
10.20:1; glyph sun 11.15:1, cloud 9.92:1, rain 8.10:1; white text 16.93:1; muted labels 6.90:1. Colour is never the only signal: every
value keeps its AIR / TRACK / HUMIDITY label and the status keeps its word and icon.
Near-collisions to know about: the sun yellow sits next to the MEDIUM tyre yellow and the
rain blue next to the WET tyre blue (different lightness, same family; the word beside the
glyph carries the state); the orange sits close to the caution band and the MEDIUM
tyre yellow, the red is the brand red already used for icons and the active tab, and the
panel's colours are text colours on a page where tyre colours are not (the Tyres and
Strategy tabs colour fills and lines). It reuses no timing purple or green, no status
colour, no livery colour and not the tyre-wet blue. Do not add more colour here.

| Tab          | Panel | Tyre-coloured | Timing-coloured | Status badges |
| ------------ | ----- | ------------- | --------------- | ------------- |
| Result       | 1     | 0             | 0               | 20            |
| Race pace    | 1     | 0             | 0               | 0             |
| Tyres        | 1     | 51            | 0               | 0             |
| Strategy     | 1     | 31            | 0               | 0             |
| Data quality | 0     | 0             | 0               | 0             |

The hero's fastest-lap purple is on screen with every tab, as before.

What it shows: the dry / mixed / wet word with an icon, and the air, track and humidity
RANGES (min to max). There is no weather time series in the data, so nothing implies a
trend over the race. The ranges include the half hour before the start (`stats_window`
is `race_window_with_lead_in`), and the line beside them says so; when `stats_window` is
`weather_feed` it says the ranges cover the whole feed. A range that is null reads "not
recorded".

Unknown or unavailable: `available: false`, `classification: "unknown"`, or a missing
`weather` block all render "Conditions not recorded" (with the backend's
`unavailable_detail` when present), never as dry and never as blank. Checked through the
real code path by rewriting the 2025 R13 response to each shape (the unavailable shape
is taken from the backend's own `_unavailable`), since no persisted session produces
one today.

It is deliberately unlike the compare page's conditions caveat: that is a left-bordered
prose WARNING on 18 of 111 sessions; this is a one-line CONTEXT strip with hairline rules
above and below, on all of them. Keep them visually distinct so the warning does not
become furniture.

### One tyre-colour source

`src/lib/tyre-colors.ts` is the only compound-colour map (the `--tyre-*` tokens). Stint
bars, pit lines, the key and the compare page's compound names all read it; UNRECOGNIZED
has no entry on purpose. Derive any different treatment from it.

## One source for team colour

`src/lib/team-colors.ts` is the only team-colour map. The race-table stripe reads
`getTeamColor(team)` (the solo shade, a shape-bounded swatch, never text). Derive any other
treatment from it; do not add a second list. Team colour is presentation, never API data.
