# Compare page: series colours

The compare page draws two or three drivers. Each driver slot (A, B, optional C) gets a
**series colour**, used in the lap-by-lap chart, the table headers, the strategy column
headers, the order list and the winner of a pair. A series colour means one thing: "this
is the first/second/third driver you picked". It carries no timing, status or brand
meaning.

## The three colours

| Slot | Token        | Value                                | Why                                                 |
| ---- | ------------ | ------------------------------------ | --------------------------------------------------- |
| A    | `--series-1` | `var(--primary)`, brand red          | What the two-driver page has always used; unchanged |
| B    | `--series-2` | `var(--foreground)`, near-white      | Same; unchanged                                     |
| C    | `--series-3` | `oklch(0.78 0.11 230)`, a light blue | New. Clear of every meaning below                   |

Slot C is also drawn **dashed** in the chart, and every series is named by its driver code
in the legend, tooltip, table header and strategy header, so colour is never the only signal.

## What the third colour had to avoid

Distances are OKLab (x100); about 12 or more reads as clearly different. Contrast is
against the panel surface (`--surface`).

| Existing meaning      | Colour                              | Distance from series 3 | Note                                                  |
| --------------------- | ----------------------------------- | ---------------------- | ----------------------------------------------------- |
| Timing: fastest lap   | purple `oklch(0.62 0.24 307)`       | 28.9                   | Never reused for a driver                             |
| Timing: personal best | green `oklch(0.8 0.19 152)`         | 20.0                   |                                                       |
| Status: finished      | muted green `oklch(0.66 0.075 145)` | 17.5                   | Nearest status colour                                 |
| Status: DNF/DNS       | red `oklch(0.62 0.23 8)`            | 35.8                   |                                                       |
| Brand red             | `oklch(0.57 0.225 29)`              | 39.1                   | Is series 1 itself                                    |
| Caution amber         | `oklch(0.82 0.16 90)`               | 25.7                   | Disagreement notes, DSQ                               |
| Wet-tyre blue         | `oklch(0.62 0.16 250)`              | 17.4                   | Nearest overall; wet tyres are not drawn on this page |

Series 3 on the panel surface: **9.45:1** (background 10.12:1). It sits clear of all of the above.

## Colour-vision-deficiency check

Simulated (Machado et al. 2009, severity 1.0). Closest pair among the three series:

| Condition    | Closest pair         | OKLab distance |
| ------------ | -------------------- | -------------- |
| Protanopia   | series 2 vs series 3 | 16.9           |
| Deuteranopia | series 2 vs series 3 | 21.8           |
| Tritanopia   | series 2 vs series 3 | 23.2           |

The three also differ in lightness (L 0.57, 0.97, 0.78), so they separate in greyscale.

## Known limitation (pre-existing, not introduced here)

Series 1 is the brand red, which measures **3.70:1** on the panel surface. That passes
for lines and large text (3:1) but is below 4.5:1 for the small bold driver-code headers
in the table and strategy columns. It was already so on the two-driver page and was left
unchanged on purpose, so the two-driver view looks exactly as before. A lighter red used
only for text would fix it, at the cost of a visible change to that view.
