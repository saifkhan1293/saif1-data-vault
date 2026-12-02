import { fewLaps, mergeCaveats } from "@/lib/sample-caveat-spec";
import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertTriangle, ArrowLeft, Plus, X } from "lucide-react";
import { useSession, useCompare, useTrackMap } from "@/lib/data-access";
import { ApiError } from "@/lib/api";
import { useSafeReducedMotion as useReducedMotion } from "@/hooks/use-safe-reduced-motion";
import {
  formatLapTime,
  formatMargin,
  formatPitTime,
  formatPosition,
  formatPositionsGained,
} from "@/lib/format";
import type {
  CompareCaveatKind,
  CompareDriver,
  CompareRanking,
  CompareResponse,
  ComparePair,
  ComparePolicy,
  NoDataDetail,
  SessionFile,
  SessionType,
} from "@/lib/types";
import { CompareCitationValue, policyLabel } from "@/components/saif1/compare/compare-citation";
import { MethodNote } from "@/components/saif1/compare/method-note";
import { ConditionsNote } from "@/components/saif1/compare/conditions-note";
import { FigureMarker } from "@/components/saif1/compare/figure-marker";
import { SeriesCode } from "@/components/saif1/compare/series-code";
import { SLOT_LABELS } from "@/components/saif1/compare/series";
import { SeriesColorsProvider } from "@/components/saif1/compare/series-context";
import { lineColors } from "@/lib/team-colors";
import { CompoundName } from "@/components/saif1/compare/compound-name";
import { TeamTag } from "@/components/saif1/compare/team-tag";
import { ClassificationBadge } from "@/components/saif1/classification-badge";
import { ProgressionChart } from "@/components/saif1/compare/progression-chart";
import { TrackMap } from "@/components/saif1/compare/track-map";
import { PageMotion } from "@/components/saif1/page-motion";
import { LoadingState, ErrorState } from "@/components/saif1/query-states";

// a and b are the two-driver comparison (unchanged URL shape, so every link
// made before the third slot existed still works). c is the optional third.
type CompareSearch = { a?: string; b?: string; c?: string };

export const Route = createFileRoute("/sessions/$year/$round/$sessionType/compare")({
  validateSearch: (search: Record<string, unknown>): CompareSearch => {
    const code = (v: unknown) => (typeof v === "string" && v ? v.toUpperCase() : undefined);
    const a = code(search["a"]);
    const b = code(search["b"]);
    const c = code(search["c"]);
    return { ...(a ? { a } : {}), ...(b ? { b } : {}), ...(c ? { c } : {}) };
  },
  head: () => ({
    meta: [
      { title: "Driver Comparison — SAIF1" },
      {
        name: "description",
        content:
          "Compare two or three drivers in one race: pace, stints, pit stops and lap-by-lap position, with the evidence behind every gap.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ComparePage,
});

const noDataMessage = (d: NoDataDetail): string => {
  switch (d.reason) {
    case "session_not_persisted":
      return "This session is not stored, so it cannot be compared.";
    case "driver_not_in_session":
      return `${d.driver ?? "That driver"} is not in this session.`;
    case "driver_did_not_run":
      return `${d.driver ?? "That driver"} did not complete a lap in this session, so there is nothing to compare.`;
  }
};

/** The 404 body's named driver, if this error is a refusal that names one. */
function refusedDriver(error: unknown): NoDataDetail | null {
  if (
    error instanceof ApiError &&
    typeof error.detail === "object" &&
    !Array.isArray(error.detail) &&
    error.detail.status === "no_data"
  ) {
    return error.detail;
  }
  return null;
}

function CompareError({ error, slots }: { error: unknown; slots: (string | undefined)[] }) {
  const refusal = refusedDriver(error);
  if (refusal) {
    // The API refuses the whole request rather than returning a partial
    // comparison, so say WHICH driver it could not resolve and in which slot.
    const slot = refusal.driver ? slots.indexOf(refusal.driver) : -1;
    return (
      <div className="query-state" role="status">
        <AlertTriangle aria-hidden="true" />
        <span>
          {noDataMessage(refusal)}
          {slot >= 0 && ` Change driver ${SLOT_LABELS[slot]} to continue.`}
        </span>
      </div>
    );
  }
  return <ErrorState error={error} label="Couldn't load this comparison" />;
}

function ComparePage() {
  const { year, round, sessionType } = Route.useParams();
  const { a, b, c } = Route.useSearch();
  const navigate = Route.useNavigate();
  const yearNum = Number(year);
  const roundNum = Number(round);
  const type = sessionType as SessionType;
  const reduced = useReducedMotion();
  const session = useSession(yearNum, roundNum, type);
  // The third slot is opened deliberately and closed deliberately; the page is
  // a normal two-driver comparison until someone adds it.
  const [openingThird, setOpeningThird] = useState(false);
  const thirdOpen = c !== undefined || openingThird;
  const slots = [a, b, thirdOpen ? c : undefined];
  const picked = slots.filter((s): s is string => Boolean(s));
  const hasDuplicate = new Set(picked).size !== picked.length;
  const compare = useCompare(yearNum, roundNum, type, slots);
  const refusal = compare.isError ? refusedDriver(compare.error) : null;

  const pick = (slot: 0 | 1 | 2, code: string) =>
    void navigate({
      search: (prev: CompareSearch) => ({ ...prev, [(["a", "b", "c"] as const)[slot]]: code }),
    });
  const removeThird = () => {
    setOpeningThird(false);
    void navigate({
      search: (prev: CompareSearch) => ({
        ...(prev.a ? { a: prev.a } : {}),
        ...(prev.b ? { b: prev.b } : {}),
      }),
    });
  };

  const title = [a ?? "—", b ?? "—", ...(thirdOpen ? [c ?? "—"] : [])];

  return (
    <PageMotion className="page-width py-10 pb-20">
      <Link
        to="/sessions/$year/$round/$sessionType"
        params={{ year, round, sessionType }}
        className="back-link"
      >
        <ArrowLeft /> Race analysis
      </Link>
      <div className="mt-8 border-b border-border pb-8">
        <span className="eyebrow">
          DRIVER COMPARISON
          {compare.data ? ` · ${compare.data.session.year} ${compare.data.session.event_name}` : ""}
        </span>
        <h1 className="display-title mt-4">
          {title.map((code, i) => (
            <span key={`${code}-${i}`}>
              {i > 0 && <span className="text-muted-foreground"> vs </span>}
              {code}
            </span>
          ))}
        </h1>
        {session.data && (
          <div className="cmp-pickers mt-6">
            <DriverSelect
              label="Driver A"
              value={a}
              taken={slots}
              session={session.data}
              invalid={refusal?.driver === a && a !== undefined}
              onChange={(code) => pick(0, code)}
            />
            <DriverSelect
              label="Driver B"
              value={b}
              taken={slots}
              session={session.data}
              invalid={refusal?.driver === b && b !== undefined}
              onChange={(code) => pick(1, code)}
            />
            {thirdOpen ? (
              <div className="cmp-third">
                <DriverSelect
                  label="Driver C"
                  value={c}
                  taken={slots}
                  session={session.data}
                  invalid={refusal?.driver === c && c !== undefined}
                  onChange={(code) => pick(2, code)}
                />
                <button
                  type="button"
                  className="cmp-add"
                  onClick={removeThird}
                  aria-label="Remove the third driver"
                >
                  <X aria-hidden="true" /> Remove
                </button>
              </div>
            ) : (
              a &&
              b && (
                <button type="button" className="cmp-add" onClick={() => setOpeningThird(true)}>
                  <Plus aria-hidden="true" /> Add a third driver
                </button>
              )
            )}
          </div>
        )}
      </div>

      {session.isPending && <LoadingState label="Loading session…" />}
      {session.isError && <ErrorState error={session.error} label="Couldn't load this session" />}
      {!a || !b ? (
        <p className="mt-8 text-muted-foreground">Pick two drivers to compare in this race.</p>
      ) : hasDuplicate ? (
        <p className="mt-8 text-muted-foreground">Pick different drivers for each slot.</p>
      ) : thirdOpen && !c ? (
        <p className="mt-8 text-muted-foreground">
          Pick a third driver, or remove it to compare the two.
        </p>
      ) : compare.isPending ? (
        <LoadingState label="Loading comparison…" />
      ) : compare.isError ? (
        <div className="mt-8">
          <CompareError error={compare.error} slots={slots} />
        </div>
      ) : (
        <CompareBody
          data={compare.data}
          session={session.data}
          reduced={reduced}
          where={{ year: yearNum, round: roundNum, type }}
        />
      )}
    </PageMotion>
  );
}

function DriverSelect({
  label,
  value,
  taken,
  session,
  invalid,
  onChange,
}: {
  label: string;
  value: string | undefined;
  /** Every slot's current pick; a driver already in another slot is disabled here. */
  taken: (string | undefined)[];
  session: SessionFile;
  invalid?: boolean;
  onChange: (code: string) => void;
}) {
  return (
    <label className={`season-select${invalid ? " is-invalid" : ""}`}>
      <span>{label.toUpperCase()}</span>
      <select
        value={value ?? ""}
        aria-invalid={invalid ? true : undefined}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="" disabled>
          Select…
        </option>
        {session.drivers.map((d) => (
          <option
            key={d.driver}
            value={d.driver}
            disabled={d.driver !== value && taken.includes(d.driver)}
          >
            {d.driver} · {d.full_name}
          </option>
        ))}
      </select>
    </label>
  );
}

function driverByCode(drivers: CompareDriver[], code: string): CompareDriver | undefined {
  return drivers.find((d) => d.driver === code);
}

function CompareBody({
  data,
  session,
  reduced,
  where,
}: {
  data: CompareResponse;
  session: SessionFile | undefined;
  reduced: boolean;
  where: { year: number; round: number; type: SessionType };
}) {
  const { drivers, pairs } = data;
  const definitions = session?.quality_policy_definitions as Record<string, string> | undefined;
  const primary = data.pace.primary_policy;
  const ranking = data.pace.ranking[primary];
  const three = drivers.length === 3;
  const only = pairs[0];
  const a = drivers[0];
  const b = drivers[1];
  if (!a || !b) return null;
  const headline = only?.policies[primary];
  const colors = lineColors(drivers, pairs);
  const colorByCode = Object.fromEntries(drivers.map((d, i) => [d.driver, colors[i] ?? ""]));

  return (
    <SeriesColorsProvider value={colorByCode}>
      <div className="mt-8 grid gap-10">
        <ConditionsNote conditions={data.conditions} />
        {three ? (
          <>
            {ranking && (
              <RankingSection ranking={ranking} drivers={drivers} pairs={pairs} policy={primary} />
            )}
            <section>
              <h2 className="panel-title">
                Pace difference, pair by pair
              </h2>
              <div className="cmp-pairs mt-4">
                {pairs.map((pair) => {
                  const first = driverByCode(drivers, pair.first);
                  const second = driverByCode(drivers, pair.second);
                  const policy = pair.policies[primary];
                  if (!first || !second || !policy) return null;
                  return (
                    <div
                      className="panel cmp-policy cmp-pair p-5"
                      key={`${pair.first}-${pair.second}`}
                    >
                      <PolicyBlock
                        eyebrow={`${pair.first} vs ${pair.second}`}
                        policy={policy}
                        a={first}
                        b={second}
                        kind={pair.caveat.kind}
                        description={definitions?.[policy.policy]}
                      />
                    </div>
                  );
                })}
              </div>
              <MethodNote pairs={pairs} />
            </section>
          </>
        ) : (
          <section>
            <h2 className="panel-title">
              Pace difference
            </h2>
            <div className="panel cmp-policy is-primary mt-4 p-6">
              {headline && (
                <PolicyBlock
                  eyebrow={`MEDIAN · ${policyLabel(headline.policy)}`}
                  policy={headline}
                  a={a}
                  b={b}
                  kind={only?.caveat.kind}
                  description={definitions?.[headline.policy]}
                />
              )}
            </div>
            <MethodNote pairs={pairs} />
          </section>
        )}

        <section>
          <h2 className="panel-title">
            Side by side
          </h2>
          <SideBySide drivers={drivers} primary={primary} />
        </section>

        <section>
          <h2 className="panel-title">
            Stints and pit stops
          </h2>
          <div
            className={`mt-4 grid gap-4 ${three ? "lg:grid-cols-3 md:grid-cols-2" : "md:grid-cols-2"}`}
          >
            {drivers.map((d, i) => (
              <StrategyColumn key={d.driver} d={d} slot={i} />
            ))}
          </div>
        </section>

        <TrackMapSection
          where={where}
          codes={drivers.map((d) => d.driver)}
          colorByCode={colorByCode}
        />

        <section>
          <h2 className="panel-title">Lap by lap</h2>
          <div className="panel mt-4 p-5">
            {session ? (
              <ProgressionChart
                session={session}
                drivers={drivers}
                colors={colors}
                reduced={reduced}
              />
            ) : (
              <LoadingState label="Loading lap-by-lap data…" />
            )}
          </div>
        </section>
      </div>
    </SeriesColorsProvider>
  );
}

/** Where each driver's race went on the circuit. Only some sessions have the telemetry. */
function TrackMapSection({
  where,
  codes,
  colorByCode,
}: {
  where: { year: number; round: number; type: SessionType };
  codes: string[];
  colorByCode: Record<string, string>;
}) {
  const map = useTrackMap(where.year, where.round, where.type, codes);
  return (
    <section>
      <h2 className="panel-title">Where each driver&apos;s race went</h2>
      <div className="panel mt-4 p-5">
        {map.isPending ? (
          <LoadingState label="Loading track map…" />
        ) : map.isError ? (
          <p className="text-sm text-muted-foreground">The track map could not be loaded.</p>
        ) : (
          <TrackMap payload={map.data} colorByCode={colorByCode} />
        )}
      </div>
    </section>
  );
}

/**
 * The backend's ordering of three drivers, shown as given. Three drivers can
 * never share a team, so this ordering always spans teams and must carry the
 * different-team caveat: a list that reads like a pace leaderboard without it
 * is the most misleading thing this page could show. The caveat text is the
 * server's, taken from a cross-team pair of this same response.
 */
function RankingSection({
  ranking,
  drivers,
  pairs,
  policy,
}: {
  ranking: CompareRanking;
  drivers: CompareDriver[];
  pairs: ComparePair[];
  policy: string;
}) {
  // A three-driver order always spans teams (no team fields three drivers), but
  // that is the backend's judgement: read it from the pairs, never from teams.
  const kind: CompareCaveatKind = pairs.some((p) => p.caveat.kind === "different_team")
    ? "different_team"
    : "same_team";
  const median = (code: string) =>
    formatLapTime(driverByCode(drivers, code)?.pace[policy]?.median_lap_time_s ?? null);
  const mean = (code: string) =>
    formatLapTime(driverByCode(drivers, code)?.pace[policy]?.mean_lap_time_s ?? null);
  return (
    <section>
      <h2 className="panel-title">
        Order by median lap
      </h2>
      <div className="panel cmp-policy is-primary cmp-ranking mt-4 p-6">
        <div className="cmp-eyebrow-row">
          <span className="eyebrow">MEDIAN · {policyLabel(policy)}</span>
          {!ranking.median_and_mean_orderings_agree && (
            <FigureMarker
              label="The median and the mean order these drivers differently"
              title="MEDIAN VS MEAN"
            >
              <p>The median and the mean put these drivers in a different order.</p>
              <p>By median: {ranking.by_median.join(" → ")}.</p>
              <p>By mean: {ranking.by_mean.join(" → ")}.</p>
              <p>Mean lap times: {ranking.by_mean.map((c) => `${c} ${mean(c)}`).join(", ")}.</p>
              <p>The median is the representative statistic, so the order shown follows it.</p>
            </FigureMarker>
          )}
        </div>
        <TeamTag kind={kind} />
        <ol className="cmp-order mt-4">
          {ranking.by_median.map((code, i) => (
            <li key={code}>
              <span className="cmp-order-n">{i + 1}</span>
              <b>
                <SeriesCode code={code} />
              </b>
              <span className="cmp-order-t">{median(code)}</span>
            </li>
          ))}
        </ol>
        {/* The ordering rests on the same medians: show each pair's caveat under it too. */}
        <FewLapsNote
          caveat={mergeCaveats(pairs.map((pair) => pair.policies[policy]?.sample_caveat))}
          published={ranking.by_median}
        />
        {ranking.not_ranked.length > 0 && (
          <div className="cmp-absent mt-4">
            <strong>Not ranked: {ranking.not_ranked.join(", ")}</strong>
            <p>
              No usable laps under this policy, so there is no median to place them by. The other
              drivers are still ordered.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

function PolicyBlock({
  eyebrow,
  policy,
  a,
  b,
  kind,
  description,
}: {
  eyebrow: string;
  policy: ComparePolicy;
  a: CompareDriver;
  b: CompareDriver;
  /** This pair's own caveat.kind: the backend decides same car / different cars. */
  kind: CompareCaveatKind | undefined;
  description: string | undefined;
}) {
  const nc = policy.not_computable;
  const fasterMedian = policy.faster_by_median;
  const level = fasterMedian === "level";
  const name = (code: string) => (code === a.driver ? a : b).full_name;
  return (
    <div>
      <span className="eyebrow">{eyebrow}</span>
      {kind && (
        <div>
          <TeamTag kind={kind} />
        </div>
      )}
      {nc ? (
        <div className="cmp-absent mt-4">
          <strong>Not computable</strong>
          <p>
            {nc.reason === "no_usable_laps"
              ? `No usable laps for ${nc.drivers.join(" and ")} under this policy, so there is no median to compare.`
              : `${nc.reason}: ${nc.drivers.join(", ")}`}
          </p>
        </div>
      ) : level ? (
        <>
          <p className="cmp-verdict mt-4">
            <b>{a.driver}</b> and <b>{b.driver}</b> are level
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            An exact tie on median lap time. Based on {policy.usable_laps[a.driver] ?? "—"} laps for{" "}
            {a.driver} and {policy.usable_laps[b.driver] ?? "—"} for {b.driver}.
          </p>
        </>
      ) : fasterMedian !== null && policy.margin_by_median_s !== null ? (
        <>
          <p className="cmp-verdict mt-4">
            <b>{fasterMedian}</b> faster by{" "}
            <CompareCitationValue
              label={`${policyLabel(policy.policy)} · ${a.driver} vs ${b.driver} median difference`}
              policy={policy.policy}
              policyDescription={description}
              a={a}
              b={b}
            >
              {formatMargin(policy.margin_by_median_s)}
            </CompareCitationValue>
            {policy.median_and_mean_agree === false && (
              <FigureMarker
                label="The median and the mean disagree on who was faster"
                title="MEDIAN VS MEAN"
              >
                <p>
                  On the median, {fasterMedian} was faster. On the mean,{" "}
                  {policy.faster_by_mean === "level"
                    ? "they were level"
                    : `${policy.faster_by_mean ?? "the other driver"} was faster`}
                  .
                </p>
                <p>
                  Mean lap times: {a.driver}{" "}
                  {formatLapTime(a.pace[policy.policy]?.mean_lap_time_s ?? null)}, {b.driver}{" "}
                  {formatLapTime(b.pace[policy.policy]?.mean_lap_time_s ?? null)}.
                </p>
                <p>The median is the representative statistic, so the figure shown follows it.</p>
              </FigureMarker>
            )}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {name(fasterMedian)} had the quicker median lap. Based on{" "}
            {policy.usable_laps[a.driver] ?? "—"} laps for {a.driver} and{" "}
            {policy.usable_laps[b.driver] ?? "—"} for {b.driver}.
          </p>
        </>
      ) : (
        <p className="mt-4 text-sm text-muted-foreground">No difference was reported.</p>
      )}
      <FewLapsNote caveat={policy.sample_caveat} published={[a.driver, b.driver]} />
    </div>
  );
}

function FewLapsNote({
  caveat,
  published,
}: {
  caveat: ComparePolicy["sample_caveat"];
  published: string[];
}) {
  const weak = fewLaps(caveat, published);
  return weak ? (
    <p className="few-laps mt-3" role="note">
      {weak.line}
    </p>
  ) : null;
}

function SideBySide({ drivers, primary }: { drivers: CompareDriver[]; primary: string }) {
  const rows: [string, (d: CompareDriver) => React.ReactNode][] = [
    ["Team", (d) => d.team ?? "—"],
    ["Grid", (d) => formatPosition(d.grid_position)],
    ["Finish", (d) => formatPosition(d.finish_position)],
    ["Places moved", (d) => movement(d.positions_gained)],
    [
      "Classification",
      (d) => (
        <ClassificationBadge
          classification={d.classification}
          status={d.status}
          reason={d.classification_reason}
        />
      ),
    ],
    ["Points", (d) => (d.points === null ? "—" : String(d.points))],
    ["Laps completed", (d) => (d.laps_completed === null ? "—" : String(d.laps_completed))],
    [
      `Median lap · ${policyLabel(primary)}`,
      (d) => formatLapTime(d.pace[primary]?.median_lap_time_s ?? null),
    ],
    [
      "Usable laps",
      (d) => {
        const p = d.pace[primary];
        return p ? `${p.usable_laps} of ${p.total_laps}` : "—";
      },
    ],
  ];
  const cols = { gridTemplateColumns: `1.3fr repeat(${drivers.length}, 1fr)` };
  return (
    <div className="panel cmp-table mt-4">
      <div className="cmp-row cmp-row-head" style={cols}>
        <span />
        {drivers.map((d, i) => (
          <span key={d.driver}>
            <SeriesCode code={d.driver} />
          </span>
        ))}
      </div>
      {rows.map(([label, cell]) => (
        <div className="cmp-row" key={label} style={cols}>
          <span>{label}</span>
          {drivers.map((d) => (
            <b key={d.driver}>{cell(d)}</b>
          ))}
        </div>
      ))}
    </div>
  );
}

function movement(n: number | null): string {
  if (n === null) return "—";
  if (n === 0) return "0";
  return `${n > 0 ? "Gained" : "Lost"} ${formatPositionsGained(n)}`;
}

function StrategyColumn({ d, slot }: { d: CompareDriver; slot: number }) {
  return (
    <div className="panel p-5">
      <p className="cmp-col-head">
        <SeriesCode code={d.driver} />
      </p>
      <p className="eyebrow mt-3">STINTS · {d.stints.count}</p>
      {d.stints.items.map((s) => (
        <div className="detail-row" key={s.stint_number}>
          <span className="cmp-stint-name">
            {s.stint_number} <CompoundName compound={s.compound} />
          </span>
          <span>
            L{s.start_lap}–{s.end_lap} · {s.stint_length} laps
          </span>
        </div>
      ))}
      <p className="eyebrow mt-4">PIT STOPS · {d.pit_stops.count}</p>
      {d.pit_stops.items.length === 0 && (
        <p className="mt-2 text-xs text-muted-foreground">No pit stops recorded.</p>
      )}
      {d.pit_stops.items.map((p) => (
        <div className="detail-row" key={p.in_lap}>
          <span className="cmp-pit-name">
            Lap {p.in_lap} <CompoundName compound={p.compound_before} />
            <span aria-hidden="true">→</span>
            {p.compound_after ? (
              <CompoundName compound={p.compound_after} />
            ) : (
              <span className="text-muted-foreground">no out-lap recorded</span>
            )}
          </span>
          <span>{formatPitTime(p.pit_lane_time_s)}</span>
        </div>
      ))}
    </div>
  );
}
