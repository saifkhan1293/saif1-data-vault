import type { SessionConditions, SessionWeather } from "@/lib/types";

/**
 * The words on the session weather panel, as a pure function of the payload. The backend sends
 * machine values only (an enum and counts) and decides every case; this only words them. No
 * threshold or window length is written here: the lead-in comes from `weather.window` and the
 * rain share from `weather.rain.race_window_coverage`. Whether tyres contradict a dry verdict
 * is `conditions.kind`, mapped and never judged from the counts.
 */
export function weatherMeaning(weather: SessionWeather): string | null {
  if (!weather.available || weather.classification === "unknown") return null;
  if (weather.classification === "dry") {
    const lead = weather.window?.lead_in_s;
    return lead === undefined
      ? "No sustained rain was recorded."
      : `No sustained rain was recorded from ${Math.round(lead / 60)} minutes before the start to the finish.`;
  }
  const share = weather.rain?.race_window_coverage;
  const covered =
    share === undefined ? "" : ` The rain flag covered ${Math.round(share * 100)}% of the race.`;
  const confound =
    weather.classification === "mixed" ? " Laps were not all run in the same conditions." : "";
  return `Sustained rain was recorded.${covered}${confound}`;
}

const count = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

/** The visible line beside a "Dry" verdict that the tyres contradict. Null in every other case. */
export function tyreContradiction(conditions: SessionConditions | undefined): string | null {
  if (conditions?.kind !== "wet_tyres_in_dry_classification") return null;
  const stints = count(conditions.wet_tyre_stints, "stint");
  const drivers = count(conditions.wet_tyre_drivers.length, "driver");
  return `Wet-weather tyres were used: ${stints} by ${drivers}. The weather record shows no sustained rain, which does not mean the track was dry.`;
}
