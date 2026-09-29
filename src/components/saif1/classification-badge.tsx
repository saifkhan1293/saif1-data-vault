import type { OfficialClassification } from "@/lib/types";

/**
 * The official classification (DNS/DSQ/CLASSIFIED/DNF), always alongside the
 * verbatim FastF1 status -- the classification says what happened, the
 * status says why. Neither replaces the other.
 *
 * Deliberately outside the timing palette (--timing-fastest / --timing-
 * personal-best): those mean "session's fastest lap" and "a driver's own
 * best lap" specifically, and a classification is not a lap time. This uses
 * its own muted/grey register so it can never be mistaken for a lap-time
 * colour. Colour is never the only signal: the abbreviation itself is text,
 * and DSQ additionally gets a dashed border.
 *
 * A Lapped driver classifies as CLASSIFIED (a finisher, laps down) -- this
 * never renders "Lapped" as if it were a retirement.
 */
export function ClassificationBadge({
  classification,
  status,
  reason,
}: {
  classification: OfficialClassification;
  status: string;
  reason: string | null;
}) {
  const detail = reason ?? status;
  const showDetail = classification !== "CLASSIFIED" || status !== "Finished";
  return (
    <span
      className={`classification-badge is-${classification.toLowerCase()}`}
      title={classification === "CLASSIFIED" ? status : `${classification} · ${detail}`}
    >
      <b>{classification}</b>
      {showDetail && <small>{detail}</small>}
    </span>
  );
}
