import { CloudOff, CloudRain, CloudSun, Sun } from "lucide-react";
import type { SessionWeather, WeatherRange } from "@/lib/types";

/**
 * Session conditions as persistent context on the race page (every section except Data
 * quality), styled as a small timing-screen panel.
 *
 * Colour is deliberate and restrained, and NEVER the only signal: every value keeps its
 * text label (AIR / TRACK / HUMIDITY) and the status keeps its word and icon. The accents
 * (racing-red rule and icon, cool tint for air, orange for track, cyan for humidity) are
 * defined as --wx-* tokens in styles.css. Do not reuse timing purple/green, status
 * colours, livery colours or the tyre colours here. It is also unlike the compare page's
 * conditions caveat (a left-bordered paragraph), which stays a warning.
 *
 * It shows RANGES only: the backend has no weather time series, so nothing here may
 * imply a trend over the race. The ranges include the half hour before the start (see
 * stats_window), and the note says so. Unknown / unavailable renders as "Conditions not
 * recorded", never as dry and never as blank.
 */
const LABEL = { dry: "Dry", mixed: "Mixed", wet: "Wet" } as const;
const MEANING = {
  dry: "No sustained rain was recorded from 30 minutes before the start to the finish.",
  mixed:
    "Sustained rain was recorded, but over less than half of the race itself: the track changed state, so laps were not all run in the same conditions.",
  wet: "Rain was recorded for at least half of the race.",
} as const;

const fmt = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

function range(r: WeatherRange | null | undefined): string | null {
  return r ? `${fmt(r.min)}–${fmt(r.max)}` : null;
}

function Reading({
  kind,
  label,
  value,
  unit,
}: {
  kind: "air" | "track" | "humidity";
  label: string;
  value: string | null;
  unit: string;
}) {
  return (
    <div className="wx-metric" data-kind={kind}>
      <span className="wx-label">{label}</span>
      {value ? (
        <b className="wx-value">
          {value}
          <small>{unit}</small>
        </b>
      ) : (
        <b className="wx-value is-missing">not recorded</b>
      )}
    </div>
  );
}

export function SessionWeatherReadout({ weather }: { weather: SessionWeather | undefined }) {
  const known =
    weather && weather.available && weather.classification !== "unknown"
      ? weather.classification
      : null;

  if (!weather || !known) {
    return (
      <div className="wx" role="note" data-state="unrecorded">
        <span className="wx-state">
          <CloudOff aria-hidden="true" />
          Conditions not recorded
        </span>
        {weather?.unavailable_detail && <p className="wx-note">{weather.unavailable_detail}</p>}
      </div>
    );
  }

  const Icon = known === "dry" ? Sun : known === "wet" ? CloudRain : CloudSun;
  const leadIn = weather.window?.lead_in_s;
  const scope =
    weather.stats_window === "race_window_with_lead_in"
      ? leadIn !== undefined
        ? `Ranges run from ${Math.round(leadIn / 60)} minutes before the start to the finish.`
        : "Ranges include the time before the start."
      : weather.stats_window === "weather_feed"
        ? "Ranges cover the whole weather feed for the session."
        : null;
  return (
    <div className="wx" role="note" data-state={known}>
      <span className="wx-state" title={MEANING[known]}>
        <Icon aria-hidden="true" />
        {LABEL[known]}
      </span>
      <Reading kind="air" label="Air" value={range(weather.air_temp_c)} unit="°C" />
      <Reading kind="track" label="Track" value={range(weather.track_temp_c)} unit="°C" />
      <Reading kind="humidity" label="Humidity" value={range(weather.humidity_pct)} unit="%" />
      {scope && <p className="wx-note">{scope}</p>}
    </div>
  );
}
