import { CloudOff, CloudRain, CloudSun, Sun } from "lucide-react";
import type { SessionWeather, WeatherRange } from "@/lib/types";

/**
 * Session conditions as persistent context on the race page (every section except Data
 * quality). CONTEXT, not a warning, so it is deliberately colourless: ordinary
 * foreground and muted text with a monochrome icon. The page already carries tyre
 * colours, status badges and the fastest-lap purple; a persistent element is the worst
 * place to spend a colour, and the wet-tyre blue means a compound, not a wet session.
 * It is also visually unlike the compare page's conditions caveat (a left-bordered
 * paragraph), which stays a warning.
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

function range(r: WeatherRange | null | undefined, unit: string): string | null {
  return r ? `${fmt(r.min)}–${fmt(r.max)} ${unit}` : null;
}

function Reading({ label, value }: { label: string; value: string | null }) {
  return (
    <span className="wx-reading">
      <span>{label}</span>
      <b>{value ?? "not recorded"}</b>
    </span>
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
        {weather?.unavailable_detail && (
          <span className="wx-note">{weather.unavailable_detail}</span>
        )}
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
      <Reading label="Air" value={range(weather.air_temp_c, "°C")} />
      <Reading label="Track" value={range(weather.track_temp_c, "°C")} />
      <Reading label="Humidity" value={range(weather.humidity_pct, "%")} />
      {scope && <span className="wx-note">{scope}</span>}
    </div>
  );
}
