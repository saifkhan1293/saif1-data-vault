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

All three series are solid lines (the third was dashed at first; solid was preferred).
Colour alone is **not** a strong enough channel for them, so there is a second one, below.

## Luminance, and why the three-driver chart carries end labels

Relative-luminance contrast between the three line colours, computed from the real tokens:

| Pair                      | Greyscale  | Protan     | Deutan     | Tritan     |
| ------------------------- | ---------- | ---------- | ---------- | ---------- |
| A (red) vs B (white)      | 4.58:1     | -          | -          | -          |
| A (red) vs C (blue)       | 2.56:1     | -          | -          | -          |
| **B (white) vs C (blue)** | **1.79:1** | **1.64:1** | **1.91:1** | **1.75:1** |

(Under each simulation the worst luminance pair is white vs blue.) 1.79:1 is weak for a
2px line; hue separates the pair for most colour-vision types, but not for greyscale or
print. Rebalancing the blue's lightness cannot fix this: red is dark and white is very
bright, so any blue lands closer to one of them (at L 0.72 the two pairs even out at about
2.1-2.2:1, still weak, and red-vs-blue drops to 1.58:1 under deuteranopia).

So with three drivers each line also carries its **driver code at its right-hand end**, in
foreground text. That identifies the line independent of colour, in greyscale and print.
Labels are nudged apart so lines that finish close together do not overprint. With two
drivers (red vs white at 4.58:1) the chart is unchanged and has no end labels.

Every series is also named by its driver code in the legend, tooltip, table header and
strategy header.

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

## Driver-code text (the former known limitation, now resolved)

Series 1 is the brand red, which measures 3.70:1 on the panel: enough for lines and large
text (3:1) but below 4.5:1 for small bold driver codes. The driver CODE is therefore always
rendered in the foreground colour with a small swatch (9px square) in the series colour
carrying identity. The chart LINE keeps the series colour, so the charts are unchanged
(verified pixel-identical against the previous version for two and three drivers).

| Element                                  | Rendered contrast |
| ---------------------------------------- | ----------------- |
| Driver code, table header (13px bold)    | 15.4:1            |
| Driver code, strategy header (13px bold) | 17.03:1           |
| Driver code, order list (18px bold)      | 17.03:1           |

## Quiet markers on the compare page

The page carries no caution-coloured panels. Two small, muted markers replace them, and
neither reuses a timing, status or series colour: both use `--muted-foreground`.

| Marker                        | What it is                                                                                                | Colour                                      | Contrast on the card |
| ----------------------------- | --------------------------------------------------------------------------------------------------------- | ------------------------------------------- | -------------------- |
| `same car` / `different cars` | Two-word tag per pair, from that pair's `caveat.kind`                                                     | `--muted-foreground`                        | 6.9:1                |
| `±`                           | Button beside a figure when `median_and_mean_agree` is false (and on the order when the orderings differ) | `--muted-foreground`                        | 6.9:1                |
| Method line (one per section) | What the tags mean, with the API's full note under "Full note"                                            | `--muted-foreground` on the page background | 7.36:1               |

Measured on the rendered page at 1280px and 390px, text hidden while sampling so only the
backdrop is read, against the brightest backdrop pixel. All pass the 4.5:1 AA bar for
normal text.

The `±` is a real button: it is reachable with Tab, opens with Enter or Space or a tap,
previews on mouse hover, pins on click, and closes with Escape or an outside click. Its
accessible name states the fact on its own ("The median and the mean disagree on who was
faster"), and the detail (which driver each statistic favours, and both mean lap times)
lives in the popover. Its hit area is 24x24px: the WCAG 2.2 AA minimum, but smaller than
the 44px comfort target.
