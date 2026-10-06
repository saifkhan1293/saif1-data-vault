# Circuit outline provenance

The track outlines on the race cards (`src/data/circuit-outlines.ts`) are SVG path
data by **ROY Jules** (GitHub: `julesr0y`). This file records where they came from
and what is and is not known about their licence. The site footer carries the
attribution; this file carries the evidence.

## What the footer says, and why it says no more

> Circuit outlines by ROY Jules (linked to https://github.com/julesr0y)

It deliberately names **no licence** and links to the author's profile rather than a
repository. The original repository is gone and the only surviving copy states a
different licence than we recorded, so any specific licence claim would be one nobody
can currently support.

## The original source

- Repository: `https://github.com/julesr0y/f1-circuits-svg` ("F1 Circuits SVG").
- **No longer available.** On 2026-10-06 the GitHub API returned 404 for it. The
  account `julesr0y` is live (12 public repositories); none of them is this one.
- The outlines were taken from its "minimal" style folder, current-era layout per
  circuit. Our records (the old header of `circuit-outlines.ts`, now removed) said
  the licence was **CC BY 4.0**. That claim cannot be re-checked: the repository it
  came from is no longer reachable.

## The mirror

- `https://github.com/MisterSix2295/f1-circuits-svg`, found by GitHub search on
  2026-10-06. A standalone repository (GitHub does not mark it as a fork), created
  2025-04-22, last pushed 2025-03-08, description "All Formula 1 circuit layouts and
  their evolutions from 1950 to nowadays."
- Its `LICENSE` file reads **MIT License, Copyright (c) 2024-2025 ROY Jules**.
- Its README makes no statement about licensing.
- Its layout is `circuits/{black,white,black-outline,white-outline}/<circuit>-<n>.svg`
  plus a `circuits.json`. There is no "minimal" folder.

## The two licence claims, side by side

| Source | Licence stated | Evidence |
|---|---|---|
| Original repo (per our old records) | CC BY 4.0 | Not re-checkable; repo is gone |
| Mirror | MIT, (c) 2024-2025 ROY Jules | The mirror's own LICENSE file |

Nobody can now confirm which is correct. Possible explanations include a licence
change by the author, or a licence file in the mirror that does not reflect the
author's intent. **This is unresolved.** As published, both licences permit use
provided the author is credited; that is a reading of the licence texts, not legal
advice.

## Geometry cross-check

To establish that the mirror is the same authored work rather than assuming it from
a repository name, one outline was compared with a shipped one. Baku, ours:

    M461.985 52.498 427.394 15.65c-3.674-3.909-10.434-4.21-14.453-.63l-98.434 87.727a83 83 0 0 0 ...

Mirror, `circuits/black/baku-1.svg`:

    M461.985 52.498 427.394 15.65c-3.674-3.909-10.434-4.21-14.453-.63l-98.434 87.727a82.471 82.471 0 0 0 ...

Identical coordinates up to the first arc; the arc radii differ only in rounding
(`83` vs `82.471`). Only Baku was compared. The other 26 original outlines were not
checked against the mirror.

## The one outline taken from the mirror

`kuala lumpur` (2026 round 16) was added after the original repository disappeared.

- File: `circuits/black/sepang-1.svg`, the single-path variant; 500x500, no
  transform, used as path data only, like the others.
- The data says only `location: "Kuala Lumpur"`; there is no circuit field. Matching
  that location to the Sepang layout came from the project advisor (the race was run
  at Sepang, Malaysia), not from anything in the data. The circuit name is not shown
  anywhere in the UI.

The other 27 outlines were not re-sourced and still come from the original repository.

## Before the site goes public

Re-source all 28 outlines from a project that is live and clearly licensed, so this
question disappears. It is not urgent, but a public site whose visuals rest on a
vanished repository with contradictory licence claims is a loose end that gets
harder to tidy later. Until then, the footer credits the author and claims nothing
else.
