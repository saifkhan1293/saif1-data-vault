import type { SessionConditions, SessionWeather } from "@/lib/types";

/**
 * The words on the session weather panel, as a pure function of the payload. The backend sends
 * machine values only (an enum and counts) and decides every case; this only words them. No
 * threshold or window length is written here: the lead-in comes from `weather.window` and the
 * rain share from `weather.rain.race_window_coverage`. Whether tyres contradict a dry verdict
 * is `conditions.kind`, mapped and never judged from the counts.
 */
export function weatherMeaning(weather: SessionWeather, threshold?: number | null): string | null {
  if (!weather.available || weather.classification === "unknown") return null;
  if (weather.classification === "dry") {
    const lead = weather.window?.lead_in_s;
    return lead === undefined
      ? "No sustained rain was recorded."
      : `No sustained rain was recorded from ${Math.round(lead / 60)} minutes before the start to the finish.`;
  }
  const share = weather.rain?.race_window_coverage;
  let covered = "";
  if (share !== undefined) {
    const printed = Math.round(share * 100);
    // The comparison explains why a race is mixed rather than wet. No default: a null or
    // missing threshold says nothing. The stored coverage is rounded while the rule compares
    // the unrounded value, so it is added only when the PRINTED figure really is below the
    // printed threshold; never "50%, below the 50%".
    const limit = typeof threshold === "number" ? Math.round(threshold * 100) : null;
    const explain =
      weather.classification === "mixed" && limit !== null && printed < limit
        ? `, below the ${limit}% that would make it wet`
        : "";
    covered = ` The rain flag covered ${printed}% of the race${explain}.`;
  }
  const confound =
    weather.classification === "mixed" ? " Laps were not all run in the same conditions." : "";
  return `Sustained rain was recorded.${covered}${confound}`;
}

const count = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

/**
 * The visible line explaining a verdict the rain flag alone would not give. Null in every other case.
 *
 * It fires on `kind === "wet_tyres_in_dry_classification"`, which is exactly the case where the stored
 * verdict is `dry` and wet tyres say otherwise - so the badge beside this line reads Mixed or Wet from
 * `track_state` while the feed recorded no rain. The sentence has to account for that gap, because a
 * reader who sees Mixed is entitled to ask which rain it means. The share is included when the backend
 * sends it: "36% of the race's laps" is the evidence, where a stint count alone is only an assertion.
 */
export function tyreContradiction(conditions: SessionConditions | undefined): string | null {
  if (conditions?.kind !== "wet_tyres_in_dry_classification") return null;
  const stints = count(conditions.wet_tyre_stints, "stint");
  const drivers = count(conditions.wet_tyre_drivers.length, "driver");
  const share = conditions.wet_tyre_lap_share;
  // Rounded for reading; the backend compares the unrounded value, so this never states the rule.
  const laps =
    typeof share === "number" && share > 0 ? `, covering ${Math.round(share * 100)}% of the race's laps,` : "";
  const tail = laps ? " " : ", ";
  return `Read from the tyres, not the rain flag: wet-weather tyres were used in ${stints} by ${drivers}${laps}${tail}while the weather feed recorded no sustained rain for this session.`;
}
