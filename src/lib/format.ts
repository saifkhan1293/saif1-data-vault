/**
 * Presentation-only formatting of raw values the API supplies (seconds as
 * numbers). Formatting is allowed; deriving new numbers is not -- these
 * functions only ever reshape a value that was already given, never
 * compute one that wasn't.
 */

/**
 * Round to whole milliseconds BEFORE splitting into minutes and seconds, so a value whose
 * fraction rounds up through 60 carries into the minute ("2:00.000") instead of rendering
 * "1:60.000". Carrying is formatting, not deriving: the displayed value is the given one
 * at the displayed precision. (mean_lap_time_s arrives at full float precision, so this is
 * reachable from real data.)
 */
function clock(seconds: number, suffix: string): string {
  const ms = Math.round(seconds * 1000);
  if (ms < 60_000) return `${(ms / 1000).toFixed(3)}${suffix}`;
  const minutes = Math.floor(ms / 60_000);
  const rest = (ms - minutes * 60_000) / 1000;
  return `${minutes}:${rest.toFixed(3).padStart(6, "0")}`;
}

/**
 * 84.976 -> "1:24.976". Values under 60s render as "SS.sss". Null when
 * usable_laps is 0 (confirmed real case: a driver retired on lap 1 has no
 * lap to derive a pace statistic from) -- rendered as "no value", per the
 * same rule the contract states for a null gap, never as "0:00.000".
 */
export function formatLapTime(seconds: number | null): string {
  if (seconds === null) return "—";
  return clock(seconds, "");
}

/**
 * Pit lane time: usually under a minute, but a red-flag suspension can push
 * this past 1800s (docs/api_contract.md). Render minutes:seconds past 60s
 * rather than a three-digit seconds count that reads as a typo. Null when
 * the car retired in the pits and never exited (confirmed real case:
 * 2024 Britain, RUS's second stop) -- there is no exit time to report.
 */
export function formatPitTime(seconds: number | null): string {
  if (seconds === null) return "—";
  return clock(seconds, "s");
}

/** A grid/finish/start position. Null in a small number of real occurrences (cause not documented) -- render "—", never 0 or blank. */
export function formatPosition(position: number | null): string {
  return position === null ? "—" : String(position);
}

/** A positions_gained value per the contract's own presentation rule: negative is a loss, never shown as "-6". Null in 2/2176 real occurrences -- render "—", not "0". */
export function formatPositionsGained(positionsGained: number | null): string {
  if (positionsGained === null) return "—";
  if (positionsGained === 0) return "0";
  return String(Math.abs(positionsGained));
}

/** "2024-03-02" -> "02 Mar 2024". */
export function formatEventDate(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  return date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

/** A margin the API already supplies as a positive number of seconds: 0.6376 -> "0.638 s". Never pass a signed difference. */
export function formatMargin(seconds: number): string {
  return `${seconds.toFixed(3)} s`;
}
