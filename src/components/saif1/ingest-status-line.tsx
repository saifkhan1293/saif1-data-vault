import { AlertTriangle } from "lucide-react";
import { useIngestStatus } from "@/lib/data-access";

// A couple of quiet days is normal between races; a week of silence is not
// (docs/api_contract.md: "propose your own cutoffs"). Only used to style an
// "ok" run -- a failed/rate_limited run is always the loud state, at any age.
const WARM_AFTER_SECONDS = 2 * 24 * 60 * 60; // 2 days
const STALE_AFTER_SECONDS = 6 * 24 * 60 * 60; // 6 days

/**
 * The staleness signal from /ingest-status, always visible in the footer
 * (never behind a settings page -- that was the whole failure mode this
 * exists to prevent). outcome is read before age: a run that FAILED recently
 * is worse than a healthy run from days ago.
 */
export function IngestStatusLine() {
  const { data: status } = useIngestStatus();
  if (!status) return null;

  const failed = status.outcome !== "ok";
  const seconds = status.age_seconds;
  const warm = !failed && seconds !== null && seconds > WARM_AFTER_SECONDS;
  const stale = failed || (seconds !== null && seconds > STALE_AFTER_SECONDS);
  const age = status.age ?? "an unknown time ago";

  const text = failed
    ? status.outcome === "rate_limited"
      ? `Data update rate-limited, last run ${age}`
      : `Data update failed, last run ${age}`
    : `Data updated ${age}`;

  return (
    <p
      className={`ingest-status${warm ? " is-warm" : ""}${stale ? " is-stale" : ""}`}
      title={`${status.sessions.due} due · ${status.sessions.updated_data} updated · ${status.sessions.failed} failed`}
    >
      {stale && <AlertTriangle aria-hidden="true" />}
      {text}
    </p>
  );
}
