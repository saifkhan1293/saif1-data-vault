# Flag provenance

The race cards on the home page are backed by a heavily darkened flag. The flags are
SVG files from **flag-icons**, used as an npm dependency. This file records the
source, how its licence was verified, which flag each venue gets and why, and how the
result was measured. The footer carries the credit; this file carries the evidence.

## Source and licence

- Project: **flag-icons** (`lipis/flag-icons`), "a curated collection of all country
  flags in SVG". Used as the npm package `flag-icons`, pinned `^7.5.0` (installed 7.5.0).
- Live: not archived, 12k+ stars, last pushed 2026-07-10, first created 2013.
- **MIT**, Copyright (c) 2013 Panayiotis Lipiridis. Verified four ways on 2026-10-06,
  and all four agree:
  1. the GitHub API's licence field (`MIT`),
  2. the repository's `LICENSE` file,
  3. the npm registry entry for `flag-icons@7.5.0` (`license: MIT`),
  4. the `LICENSE` file shipped inside the installed package.
- The README makes no licensing carve-outs.

This is the contrast with the circuit outlines (`docs/circuit-outline-provenance.md`),
where the source repository vanished and the surviving copy contradicted our records.
Here there is one clear licence on a live project.

The licence text, kept with the work as MIT requires for copies and substantial
portions:

> The MIT License (MIT)
>
> Copyright (c) 2013 Panayiotis Lipiridis
>
> Permission is hereby granted, free of charge, to any person obtaining a copy of
> this software and associated documentation files (the "Software"), to deal in
> the Software without restriction, including without limitation the rights to
> use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies
> of the Software, and to permit persons to whom the Software is furnished to do
> so, subject to the following conditions:
>
> The above copyright notice and this permission notice shall be included in all
> copies or substantial portions of the Software.
>
> THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
> IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
> FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
> AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
> LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
> OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
> SOFTWARE.

This is a reading of the licence text, not legal advice.

## How it is used

- `src/data/circuit-outlines.ts` imports 22 SVGs (`flag-icons/flags/4x3/<iso>.svg`) and
  exposes `circuitFlags`, keyed on lowercased `location` exactly like the outlines.
- `CircuitFlag` (`src/components/saif1/home-motion.tsx`) renders it as
  `<img alt="" aria-hidden="true" loading="lazy">` plus a veil. It is **decorative**:
  the location text on the card is what tells a reader where the race was.
- The "fabric" feel is CSS only (a faint sheen and a very low-opacity weave). No
  photographic images, no raster flags.
- No asset directory is committed. The flags come from `node_modules` at build time.

## Keyed on `location`, never `country`

FastF1's `country` follows the event name, not the venue. 2026 round 16 is the "Bahrain
Grand Prix" with `country: "Bahrain"`, but `location: "Kuala Lumpur"`, and it was run in
Malaysia. A flag keyed on `country` would fly Bahrain's over a Malaysian race. Each
location below is mapped to the country the venue is actually in, checked venue by
venue rather than inferred from the event name or the API's `country`.

| `location` (lowercased key) | Venue country | Flag | API `country` agrees? |
|---|---|---|---|
| austin | United States | us | yes |
| baku | Azerbaijan | az | yes |
| barcelona | Spain | es | yes |
| budapest | Hungary | hu | yes |
| imola | Italy | it | yes |
| jeddah | Saudi Arabia | sa | yes |
| **kuala lumpur** | **Malaysia** | **my** | **no: API says "Bahrain"** |
| las vegas | United States | us | yes |
| lusail | Qatar | qa | yes |
| madrid | Spain | es | yes |
| marina bay | Singapore | sg | yes |
| melbourne | Australia | au | yes |
| mexico city | Mexico | mx | yes |
| miami | United States | us | yes |
| miami gardens | United States | us | yes |
| monaco | Monaco | mc | yes |
| monte carlo | Monaco | mc | yes |
| montréal | Canada | ca | yes |
| monza | Italy | it | yes |
| sakhir | Bahrain | bh | yes |
| shanghai | China | cn | yes |
| silverstone | United Kingdom | gb | yes ("Great Britain" / "United Kingdom") |
| spa-francorchamps | Belgium | be | yes |
| spielberg | Austria | at | yes |
| suzuka | Japan | jp | yes |
| são paulo | Brazil | br | yes |
| yas island | United Arab Emirates | ae | yes ("Abu Dhabi" / "United Arab Emirates") |
| zandvoort | Netherlands | nl | yes |

28 locations, the full set seen in the API across 2023-2026. Kuala Lumpur is the only
one where `country` and the venue disagree today. A new mid-season venue is one entry in
`circuitOutlinePaths` and one in `circuitFlags` (keep the two key sets identical). A
location with no flag simply renders no flag, like a missing outline.

## Weight

Vite inlines assets under 4 KB, so 18 of the 22 flags are inlined (about 10 KB in all).
Four are separate files: Brazil 7 KB, Saudi Arabia 10 KB, **Spain 81 KB and Mexico 85 KB**
(both carry a detailed coat of arms). The artwork is left intact rather than simplified.
Each image is `loading="lazy"`, so a card only fetches its flag near the viewport, and
the two Spanish cards share one file.

## Contrast measurements (2026-10-06)

Measured on the real rendered cards for all 28 flags (86 cards across 2023-2026): each
text element's colour against the **brightest** backdrop pixel in its box, the strictest
reading. WCAG AA needs 4.5:1 for normal text and 3:1 for large text and graphics.

| Element | Worst case across all 28 flags |
|---|---|
| Event name (20px bold, large) | 13.15 |
| "View analysis" (12px bold) | 14.93 |
| Location line (13px) | 5.49 |
| Date and winner (11px mono) | 5.70 |
| R-number (20px bold, large; needs 3:1) | 4.04 |
| Circuit outline, idle and hovered (needs 3:1) | 9.83 |

Light-dominant, Japan (Suzuka): text 4.04 to 15.70, outline 9.83.
Red-dominant, China (Shanghai): text 4.46 to 15.72; Bahrain (Sakhir): 4.11 to 15.77;
Canada (Montréal): 4.04 to 15.11; Monaco: 5.49 to 15.11. Neither Argentina nor Finland
is in the set.

Two changes came out of measuring rather than judging by eye: the veil was darkened
because the R-number measured 3.05:1 (barely inside the large-text bar), and the
outline's hover colour no longer turns brand red, because brand red over a flag measured
about 2:1 (4.1:1 over flat black). The hover cue is the red border glow and the red
travelling dot, which now has a light rim.

### Status, timing and brand colours

None of these colours appears on a race card today. For reference, over the brightest
backdrop pixel in the card's meta rows versus the plain card surface:

| Colour | Over the worst flag | Over the plain card surface |
|---|---|---|
| Timing green | 8.78 | 10.64 |
| Status green (FINISHED) | 5.08 | 6.16 |
| Status red (DNF/DNS) | 3.73 | 4.52 |
| Timing purple | 3.74 | 4.53 |
| Brand red | 3.06 | 3.70 |

A flag costs these colours roughly 0.6 to 0.8 points. The status red and timing purple
fall below 4.5:1 for small text on the lightest flags, so a badge placed on a card would
need its own darker plate (the existing badges already have tinted backgrounds), not the
bare flag behind it.
