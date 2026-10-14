import * as Popover from "@radix-ui/react-popover";
import { Braces, X } from "lucide-react";
import { formatLapTime } from "@/lib/format";
import { SERIES_COLORS } from "@/components/saif1/compare/series";
import type { CompareDriver } from "@/lib/types";

const reasonLabels: Record<string, string> = {
  deleted: "Deleted",
  pit_in: "Pit in",
  pit_out: "Pit out",
  inaccurate: "Inaccurate",
  red_flag: "Red flag",
  safety_car: "Safety car",
  virtual_safety_car: "Virtual safety car",
  yellow_flag: "Yellow flag",
};

const policyLabels: Record<string, string> = {
  all_usable_laps: "All usable laps",
  representative_race_pace: "Representative race pace",
  green_flag_pace: "Green-flag pace",
};

export function policyLabel(policy: string): string {
  return policyLabels[policy] ?? policy;
}

/**
 * The evidence behind a pace delta, for BOTH drivers: laps used, laps
 * excluded, the reason breakdown, the policy that produced it. Everything is
 * read from the compare response; nothing is recomputed.
 */
export function CompareCitationValue({
  children,
  label,
  policy,
  policyDescription,
  a,
  b,
  slots = [0, 1],
}: {
  children: React.ReactNode;
  label: string;
  policy: string;
  policyDescription: string | undefined;
  a: CompareDriver;
  b: CompareDriver;
  /** Series slot of each driver (0-2), so a driver keeps its colour in a 3-driver view. */
  slots?: [number, number];
}) {
  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <button type="button" className="citation-value" aria-label={`Inspect source for ${label}`}>
          <span>{children}</span>
          <Braces aria-hidden="true" />
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          className="citation-panel cmp-citation"
          sideOffset={8}
          collisionPadding={16}
        >
          <div className="flex items-start justify-between gap-6">
            <div>
              <p className="eyebrow">SOURCE TRACE · BOTH DRIVERS</p>
              <h3 className="mt-1 font-semibold text-foreground">{label}</h3>
            </div>
            <Popover.Close className="icon-button" aria-label="Close source panel">
              <X />
            </Popover.Close>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">Policy · {policyLabel(policy)}</p>
          {policyDescription && (
            <p className="mt-1 text-xs text-muted-foreground">{policyDescription}</p>
          )}
          <div className="cmp-citation-cols">
            {[a, b].map((d, i) => {
              const pace = d.pace[policy];
              return (
                <div key={d.driver}>
                  <p className="cmp-col-head" style={{ color: SERIES_COLORS[slots[i] ?? i] }}>
                    {d.driver}
                  </p>
                  {pace ? (
                    <>
                      <div className="source-summary">
                        <div>
                          <span>USED</span>
                          <strong>{pace.usable_laps}</strong>
                        </div>
                        <div>
                          <span>EXCLUDED</span>
                          <strong>{pace.excluded_laps}</strong>
                        </div>
                      </div>
                      <p className="mt-2 text-xs text-muted-foreground">
                        {pace.usable_laps} of {pace.total_laps} laps · median{" "}
                        {formatLapTime(pace.median_lap_time_s)}
                      </p>
                      <div className="mt-2 grid gap-y-1">
                        {Object.entries(pace.excluded_by_reason).map(([reason, detail]) => (
                          <div
                            key={reason}
                            className="flex justify-between gap-3 border-b border-border/60 pb-1 text-xs"
                          >
                            <span className="text-muted-foreground">
                              {reasonLabels[reason] ?? reason}
                            </span>
                            <span className="font-mono text-foreground">{detail.count}</span>
                          </div>
                        ))}
                      </div>
                    </>
                  ) : (
                    <p className="mt-2 text-xs text-muted-foreground">
                      No pace record under this policy.
                    </p>
                  )}
                </div>
              );
            })}
          </div>
          <p className="mt-3 text-[11px] text-muted-foreground">
            Reasons overlap (a pit-in lap is also inaccurate), so they do not sum to the excluded
            total.
          </p>
          <Popover.Arrow className="fill-elevated" />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
