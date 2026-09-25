import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertTriangle, ArrowLeft, GitCompareArrows, Gauge, TimerReset } from "lucide-react";
import { useSession, useCompare } from "@/lib/data-access";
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
  CompareDriver,
  CompareResponse,
  ComparePolicy,
  NoDataDetail,
  SessionFile,
  SessionType,
} from "@/lib/types";
import { CaveatBanner } from "@/components/saif1/compare/caveat-banner";
import { CompareCitationValue, policyLabel } from "@/components/saif1/compare/compare-citation";
import { ProgressionChart } from "@/components/saif1/compare/progression-chart";
import { PageMotion } from "@/components/saif1/page-motion";
import { LoadingState, ErrorState } from "@/components/saif1/query-states";

type CompareSearch = { a?: string; b?: string };

export const Route = createFileRoute("/sessions/$year/$round/$sessionType/compare")({
  validateSearch: (search: Record<string, unknown>): CompareSearch => {
    const code = (v: unknown) => (typeof v === "string" && v ? v.toUpperCase() : undefined);
    const a = code(search["a"]);
    const b = code(search["b"]);
    return { ...(a ? { a } : {}), ...(b ? { b } : {}) };
  },
  head: () => ({
    meta: [
      { title: "Driver Comparison — SAIF1" },
      {
        name: "description",
        content:
          "Compare two drivers in one race: pace, stints, pit stops and lap-by-lap position, with the evidence behind every gap.",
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

function CompareError({ error }: { error: unknown }) {
  if (
    error instanceof ApiError &&
    typeof error.detail === "object" &&
    !Array.isArray(error.detail) &&
    error.detail.status === "no_data"
  ) {
    return (
      <div className="query-state" role="status">
        <AlertTriangle aria-hidden="true" />
        <span>{noDataMessage(error.detail)}</span>
      </div>
    );
  }
  return <ErrorState error={error} label="Couldn't load this comparison" />;
}

function ComparePage() {
  const { year, round, sessionType } = Route.useParams();
  const { a, b } = Route.useSearch();
  const navigate = Route.useNavigate();
  const yearNum = Number(year);
  const roundNum = Number(round);
  const type = sessionType as SessionType;
  const reduced = useReducedMotion();
  const session = useSession(yearNum, roundNum, type);
  const compare = useCompare(yearNum, roundNum, type, a, b);
  const same = a !== undefined && a === b;

  const pick = (which: "a" | "b", code: string) =>
    void navigate({ search: (prev: CompareSearch) => ({ ...prev, [which]: code }) });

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
          {a ?? "—"} <span className="text-muted-foreground">vs</span> {b ?? "—"}
        </h1>
        {session.data && (
          <div className="cmp-pickers mt-6">
            <DriverSelect
              label="Driver A"
              value={a}
              other={b}
              session={session.data}
              onChange={(c) => pick("a", c)}
            />
            <DriverSelect
              label="Driver B"
              value={b}
              other={a}
              session={session.data}
              onChange={(c) => pick("b", c)}
            />
          </div>
        )}
      </div>

      {session.isPending && <LoadingState label="Loading session…" />}
      {session.isError && <ErrorState error={session.error} label="Couldn't load this session" />}
      {!a || !b ? (
        <p className="mt-8 text-muted-foreground">Pick two drivers to compare in this race.</p>
      ) : same ? (
        <p className="mt-8 text-muted-foreground">Pick two different drivers.</p>
      ) : compare.isPending ? (
        <LoadingState label="Loading comparison…" />
      ) : compare.isError ? (
        <div className="mt-8">
          <CompareError error={compare.error} />
        </div>
      ) : (
        <CompareBody data={compare.data} session={session.data} reduced={reduced} />
      )}
    </PageMotion>
  );
}

function DriverSelect({
  label,
  value,
  other,
  session,
  onChange,
}: {
  label: string;
  value: string | undefined;
  other: string | undefined;
  session: SessionFile;
  onChange: (code: string) => void;
}) {
  return (
    <label className="season-select">
      <span>{label.toUpperCase()}</span>
      <select value={value ?? ""} onChange={(e) => onChange(e.target.value)}>
        <option value="" disabled>
          Select…
        </option>
        {session.drivers.map((d) => (
          <option key={d.driver} value={d.driver} disabled={d.driver === other}>
            {d.driver} · {d.full_name}
          </option>
        ))}
      </select>
    </label>
  );
}

function CompareBody({
  data,
  session,
  reduced,
}: {
  data: CompareResponse;
  session: SessionFile | undefined;
  reduced: boolean;
}) {
  const { a, b } = data.drivers;
  const definitions = session?.quality_policy_definitions as Record<string, string> | undefined;
  const primary = data.pace.primary_policy;
  const policies = Object.values(data.pace.policies).sort(
    (x, y) => Number(y.policy === primary) - Number(x.policy === primary),
  );
  return (
    <div className="mt-8 grid gap-10">
      <CaveatBanner caveat={data.caveat} />

      <section>
        <h2 className="panel-title">
          <Gauge /> Pace difference
        </h2>
        <div className="panel cmp-policy is-primary mt-4 p-6">
          {policies.map((p) => (
            <PolicyBlock
              key={p.policy}
              policy={p}
              primary={p.policy === primary}
              a={a}
              b={b}
              description={definitions?.[p.policy]}
            />
          ))}
        </div>
      </section>

      <section>
        <h2 className="panel-title">
          <GitCompareArrows /> Side by side
        </h2>
        <SideBySide a={a} b={b} primary={primary} />
      </section>

      <section>
        <h2 className="panel-title">
          <TimerReset /> Stints and pit stops
        </h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <StrategyColumn d={a} tone="a" />
          <StrategyColumn d={b} tone="b" />
        </div>
      </section>

      <section>
        <h2 className="panel-title">Lap by lap</h2>
        <div className="panel mt-4 p-5">
          {session ? (
            <ProgressionChart session={session} data={data} reduced={reduced} />
          ) : (
            <LoadingState label="Loading lap-by-lap data…" />
          )}
        </div>
      </section>
    </div>
  );
}

function PolicyBlock({
  policy,
  primary,
  a,
  b,
  description,
}: {
  policy: ComparePolicy;
  primary: boolean;
  a: CompareDriver;
  b: CompareDriver;
  description: string | undefined;
}) {
  const nc = policy.not_computable;
  const fasterMedian = policy.faster_by_median;
  const name = (code: string) => (code === a.driver ? a : b).full_name;
  return (
    <div className={primary ? "cmp-block" : "cmp-block is-secondary"}>
      <span className="eyebrow">
        {primary ? "HEADLINE · MEDIAN" : "STRICTER CHECK · MEDIAN"} · {policyLabel(policy.policy)}
      </span>
      {nc ? (
        <div className="cmp-absent mt-4">
          <strong>Not computable</strong>
          <p>
            {nc.reason === "no_usable_laps"
              ? `No usable laps for ${nc.drivers.join(" and ")} under this policy, so there is no median to compare.`
              : `${nc.reason}: ${nc.drivers.join(", ")}`}
          </p>
        </div>
      ) : fasterMedian !== null && policy.margin_by_median_s !== null ? (
        <>
          <p className="cmp-verdict mt-4">
            <b>{fasterMedian}</b> faster by{" "}
            <CompareCitationValue
              label={`${policyLabel(policy.policy)} · median difference`}
              policy={policy.policy}
              policyDescription={description}
              a={a}
              b={b}
            >
              {formatMargin(policy.margin_by_median_s)}
            </CompareCitationValue>
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {name(fasterMedian)} on median lap time. Usable laps: {a.driver} {policy.usable_laps.a},{" "}
            {b.driver} {policy.usable_laps.b}.
          </p>
          {policy.median_and_mean_agree === false && (
            <div className="cmp-disagree mt-4" role="note">
              <strong>The median and the mean disagree.</strong>
              <p>
                On the median, {fasterMedian} was faster.
                {policy.faster_by_mean
                  ? ` On the mean, ${policy.faster_by_mean} was faster.`
                  : ""}{" "}
                Mean lap times: {a.driver}{" "}
                {formatLapTime(a.pace[policy.policy]?.mean_lap_time_s ?? null)}, {b.driver}{" "}
                {formatLapTime(b.pace[policy.policy]?.mean_lap_time_s ?? null)}. The median is the
                representative statistic, so it leads.
              </p>
            </div>
          )}
          {policy.median_and_mean_agree === true && (
            <p className="mt-3 text-xs text-muted-foreground">The mean agrees on who was faster.</p>
          )}
        </>
      ) : (
        <p className="mt-4 text-sm text-muted-foreground">No difference was reported.</p>
      )}
      {description && <p className="mt-4 text-[11px] text-muted-foreground">{description}</p>}
    </div>
  );
}

function SideBySide({ a, b, primary }: { a: CompareDriver; b: CompareDriver; primary: string }) {
  const pa = a.pace[primary];
  const pb = b.pace[primary];
  const rows: [string, string, string][] = [
    ["Team", a.team ?? "—", b.team ?? "—"],
    ["Grid", formatPosition(a.grid_position), formatPosition(b.grid_position)],
    ["Finish", formatPosition(a.finish_position), formatPosition(b.finish_position)],
    ["Places moved", movement(a.positions_gained), movement(b.positions_gained)],
    ["Status", a.status, b.status],
    [
      "Points",
      a.points === null ? "—" : String(a.points),
      b.points === null ? "—" : String(b.points),
    ],
    [
      "Laps completed",
      a.laps_completed === null ? "—" : String(a.laps_completed),
      b.laps_completed === null ? "—" : String(b.laps_completed),
    ],
    [
      `Median lap · ${policyLabel(primary)}`,
      formatLapTime(pa?.median_lap_time_s ?? null),
      formatLapTime(pb?.median_lap_time_s ?? null),
    ],
    [
      "Usable laps",
      pa ? `${pa.usable_laps} of ${pa.total_laps}` : "—",
      pb ? `${pb.usable_laps} of ${pb.total_laps}` : "—",
    ],
  ];
  return (
    <div className="panel cmp-table mt-4">
      <div className="cmp-row cmp-row-head">
        <span />
        <span className="cmp-col-a">{a.driver}</span>
        <span className="cmp-col-b">{b.driver}</span>
      </div>
      {rows.map(([label, va, vb]) => (
        <div className="cmp-row" key={label}>
          <span>{label}</span>
          <b>{va}</b>
          <b>{vb}</b>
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

function StrategyColumn({ d, tone }: { d: CompareDriver; tone: "a" | "b" }) {
  return (
    <div className="panel p-5">
      <p className={`cmp-col-head cmp-col-${tone}`}>{d.driver}</p>
      <p className="eyebrow mt-3">STINTS · {d.stints.count}</p>
      {d.stints.items.map((s) => (
        <div className="detail-row" key={s.stint_number}>
          <span>
            {s.stint_number} · {s.compound}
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
          <span>
            Lap {p.in_lap} · {p.compound_before} → {p.compound_after ?? "no out-lap recorded"}
          </span>
          <span>{formatPitTime(p.pit_lane_time_s)}</span>
        </div>
      ))}
    </div>
  );
}
