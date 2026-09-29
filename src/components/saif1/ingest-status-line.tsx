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

  // Three tiers, not two: a rate limit is an upstream constraint, self-healing
  // on the next run, not a failure -- nothing is broken and nothing needs
  // doing, so it must never read as loud as "failed". It still escalates with
  // age on the same curve as "ok", since a rate limit that persists for a
  // week does mean the backlog is not clearing.
  const failed = status.outcome === "failed";
  const rateLimited = status.outcome === "rate_limited";
  const seconds = status.age_seconds;
  const old = seconds !== null && seconds > WARM_AFTER_SECONDS;
  const veryOld = seconds !== null && seconds > STALE_AFTER_SECONDS;
  const warm = (status.outcome === "ok" && old) || (rateLimited && !veryOld);
  const stale = failed || veryOld;
  const age = status.age ?? "an unknown time ago";

  const text = failed
    ? `Data update failed, last run ${age}`
    : rateLimited
      ? `Data update paused (rate limit), last run ${age}`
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
