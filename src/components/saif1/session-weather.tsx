import { CloudOff } from "lucide-react";
import { tyreContradiction, weatherMeaning } from "@/lib/weather-spec";
import type { SessionConditions, SessionWeather, WeatherRange } from "@/lib/types";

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
/**
 * Two-tone weather glyphs (outlines from the lucide sun / cloud-sun / cloud-rain icons,
 * split so each part can take its own colour): the sun is warm, the cloud is a cool
 * neutral and the rain is blue. Dry is the sun, mixed is cloud and sun, wet is cloud and
 * rain. The word beside it carries the state, so colour is never the only signal.
 */
function WeatherGlyph({ state }: { state: "dry" | "mixed" | "wet" }) {
  return (
    <svg
      className="wx-glyph"
      viewBox="0 0 24 24"
      fill="none"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {state === "dry" && (
        <g className="wx-sun">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M2 12h2M20 12h2m-15.07-7.07 1.41 1.41m11.32 11.32 1.41 1.41M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
        </g>
      )}
      {state === "mixed" && (
        <>
          <path
            className="wx-sun"
            d="M12 2v2m-7.07.93 1.41 1.41M20 12h2m-2.93-7.07-1.41 1.41M15.947 12.65a4 4 0 0 0-5.925-4.128"
          />
          <path className="wx-cloud" d="M13 22H7a5 5 0 1 1 4.9-6H13a3 3 0 0 1 0 6Z" />
        </>
      )}
      {state === "wet" && (
        <>
          <path className="wx-cloud" d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242" />
          <path className="wx-rain" d="M16 14v6M8 14v6M12 16v6" />
        </>
      )}
    </svg>
  );
}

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

export function SessionWeatherReadout({
  weather,
  conditions,
}: {
  weather: SessionWeather | undefined;
  conditions?: SessionConditions | undefined;
}) {
  // The headline word answers "was the track wet?", not "was rain recorded?". Those differ: São
  // Paulo 2026 was run by all 21 drivers on intermediates while the feed honestly recorded no
  // rain in the window, because the downpour began after the flag. The badge therefore prefers
  // the backend's track_state, which folds in wet-tyre use and can only escalate the stored
  // verdict. An older API sends no track_state, so fall back to the stored classification
  // rather than showing nothing.
  const stored =
    weather && weather.available && weather.classification !== "unknown"
      ? weather.classification
      : null;
  const derived = conditions?.track_state;
  const known = derived && derived !== "unknown" ? derived : stored;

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

  const contradiction = tyreContradiction(conditions);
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
      <span className="wx-state" title={weatherMeaning(weather, conditions?.wet_race_coverage_threshold) ?? undefined}>
        {/* The glyph follows the headline word, so a Mixed badge never shows a sun. */}
        <WeatherGlyph state={known} />
        {LABEL[known]}
      </span>
      <Reading kind="air" label="Air" value={range(weather.air_temp_c)} unit="°C" />
      <Reading kind="track" label="Track" value={range(weather.track_temp_c)} unit="°C" />
      <Reading kind="humidity" label="Humidity" value={range(weather.humidity_pct)} unit="%" />
      {scope && <p className="wx-note">{scope}</p>}
      {/* Visible, not a hover: it contradicts the verdict word beside it. */}
      {contradiction && <p className="wx-contradiction">{contradiction}</p>}
    </div>
  );
}
