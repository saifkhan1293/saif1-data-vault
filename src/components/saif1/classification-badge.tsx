import type { OfficialClassification } from "@/lib/types";

/**
 * The official classification (DNS/DSQ/CLASSIFIED/DNF), always alongside the
 * verbatim FastF1 status -- the classification says what happened, the
 * status says why. Neither replaces the other.
 *
 * CLASSIFIED displays as "FINISHED" (plain wording for a visitor); DNS, DSQ
 * and DNF keep their official abbreviations, which a fan reads instantly.
 * A Lapped driver still classifies as CLASSIFIED/FINISHED -- distinguished
 * by its own laps-down/status detail, never by withholding the word.
 *
 * Colour uses the STATUS tokens (--status-finished/--status-nonfinish/
 * --status-dsq in styles.css), never the TIMING tokens (--timing-fastest /
 * --timing-personal-best): those mean "session's fastest lap" and "a
 * driver's own best lap" specifically, and a classification is not a lap
 * time. Colour is never the only signal: the word itself carries the
 * meaning, and DSQ additionally gets a dashed border.
 */
const DISPLAY_LABEL: Record<OfficialClassification, string> = {
  CLASSIFIED: "FINISHED",
  DNF: "DNF",
  DNS: "DNS",
  DSQ: "DSQ",
};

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
      <b>{DISPLAY_LABEL[classification]}</b>
      {showDetail && <small>{detail}</small>}
    </span>
  );
}
