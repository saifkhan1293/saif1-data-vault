/**
 * The gap-measurement definition from docs/api_contract.md ("The gap
 * measurement - MUST be shown wherever a gap appears"). Verbatim: do not
 * reword, shorten, or call a gap "the interval" or live timing.
 */
export const GAP_DEFINITION =
  "A gap here is a lap-line difference: how many seconds later a car completed the lap than the car ahead (or the leader) did, from lap-completion times. It is not the live-timing interval, which it can differ from by more than a second in about 3% of laps, mostly at restarts and pit laps.";
