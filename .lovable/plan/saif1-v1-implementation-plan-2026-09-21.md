# SAIF1 V1 implementation plan

## Build
- Establish the dark broadcast-grade design system, typography, motion rules, navigation, and responsive page shell.
- Add one typed data-access module backed by a clearly isolated mock-data folder. All rendered statistics will be read directly from that data; the browser will not derive metrics.
- Build the race analysis screen first with Result, Race Pace, Tyres, Strategy, and Data Quality views.
- Create a reusable citation chip and source panel for inspectable numbers, including used/excluded lap counts and reason breakdowns.
- Add Home, Driver, and Ask SAIF1 screens with clear sample/mock labels and distinct page metadata.

## Interaction and quality
- Add short motion transitions, staggered race cards, chart reveals, count-up display values, and reduced-motion fallbacks.
- Keep tyre and pit timelines horizontally scrollable on narrow screens.
- Ensure keyboard access, visible focus states, aligned monospace timing data, and accessible contrast.
- Verify the pages at desktop and mobile sizes and confirm the preview builds without errors.

## Technical details
- React 19 and TanStack Start routes with Tailwind v4 semantic tokens.
- Motion for React for animation and Recharts for data visualisation.
- Static mock JSON imported only by `src/lib/data-access.ts`; replacing that module will be the API migration point.
