# SAIF1 Cinematic Motion Pass

## Goal
Transform the existing SAIF1 interface into a fast, broadcast-grade red-and-black experience while preserving every route, dataset, citation, and analysis flow.

## What will change
- Add a once-per-session, skippable SAIF1 line-draw intro with progress counter; skip automatically for reduced motion.
- Recompose the home opening with stacked SAIF1 type, animated telemetry traces, restrained parallax, live race countdown, count-up stats, scanlines, and an off-screen-aware marquee.
- Add an original abstract single-seater SVG divider with scroll-drawn outline, wheel rotation, speed lines, and a red motion trail.
- Turn the race archive into numbered, pinned editorial sections with clipped title reveals and staggered race-card entrances.
- Add lightweight circuit-outline artwork to race cards, including trace-on-hover and a one-lap red marker, plus supplied race details.
- Add global scroll progress, film grain, interactive cursor treatment, button sweeps, table-row accents, and coordinated page wipes.
- Extend viewport-entry motion to existing charts, bars, metrics, and section headings without changing their values or calculations.

## Existing behavior preserved
- All current pages, navigation destinations, responsive timelines, tabs, sample-data labels, citations, and JSON-only data access remain intact.
- No logos, driver photos, real liveries, team badges, or real-world team visual identity will be introduced.
- No WebGL, 3D, video, backend changes, or new analysis logic.

## Technical details
- Build shared motion primitives in focused React components using Motion and transform/opacity animation only.
- Keep the custom car and circuit graphics as compact inline SVG paths.
- Use session storage for the intro, hydration-safe client effects for timers/cursor, and route-state-driven transition overlays.
- Pause repeating hero and marquee work when off-screen using viewport observation.
- Disable the intro and all movement under `prefers-reduced-motion`; preserve visible keyboard focus and touch behavior.
- Verify the home, race, driver, and Ask pages at desktop and phone widths, including horizontal timelines and route transitions.
