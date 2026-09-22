import * as Popover from "@radix-ui/react-popover";
import { Braces, X } from "lucide-react";
import type { Citation } from "@/lib/data-access";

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

export function CitationValue({
  children,
  citation,
  label,
}: {
  children: React.ReactNode;
  citation: Citation;
  label: string;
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
        <Popover.Content className="citation-panel" sideOffset={8} collisionPadding={16}>
          <div className="flex items-start justify-between gap-6">
            <div>
              <p className="eyebrow">SOURCE TRACE</p>
              <h3 className="mt-1 font-semibold text-foreground">{label}</h3>
            </div>
            <Popover.Close className="icon-button" aria-label="Close source panel">
              <X />
            </Popover.Close>
          </div>
          <div className="source-summary">
            <div>
              <span>USED</span>
              <strong>{citation.used}</strong>
            </div>
            <div>
              <span>EXCLUDED</span>
              <strong>{citation.excluded}</strong>
            </div>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            Policy · {policyLabels[citation.policy] ?? citation.policy}
          </p>
          {citation.policyDescription && (
            <p className="mt-1 text-xs text-muted-foreground">{citation.policyDescription}</p>
          )}
          <div className="mt-3 grid grid-cols-2 gap-x-5 gap-y-2">
            {Object.entries(citation.reasons).map(([reason, count]) => (
              <div
                key={reason}
                className="flex justify-between gap-3 border-b border-border/60 pb-1 text-xs"
              >
                <span className="text-muted-foreground">{reasonLabels[reason] ?? reason}</span>
                <span className="font-mono text-foreground">{count}</span>
              </div>
            ))}
          </div>
          <Popover.Arrow className="fill-elevated" />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
