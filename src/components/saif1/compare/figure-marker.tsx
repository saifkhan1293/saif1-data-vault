import { useRef, useState } from "react";
import * as Popover from "@radix-ui/react-popover";
import { X } from "lucide-react";

/**
 * A small muted glyph beside a figure that carries a caveat: "±" where the choice
 * of average changes it (the median and the mean disagree), "~" where part of it is
 * reconstructed (a speed-trap value carried forward). The explanation lives in a popover and
 * is reachable without a mouse: the marker is a real button, so Tab reaches
 * it and Enter or Space opens it; touch taps open it; Escape closes it. Mouse
 * hover also previews it, and a click pins it open. It is never hover-only,
 * and its accessible name states the fact on its own.
 */
export function FigureMarker({
  glyph = "±",
  label,
  title,
  children,
}: {
  /** The visible mark. Decorative: the accessible name is `label`. */
  glyph?: string;
  /** Accessible name, e.g. "Median and mean disagree on who was faster". */
  label: string;
  title: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const pinned = useRef(false);
  const closeTimer = useRef<number | undefined>(undefined);
  const cancelClose = () => window.clearTimeout(closeTimer.current);
  const closeSoon = () => {
    cancelClose();
    closeTimer.current = window.setTimeout(() => {
      if (!pinned.current) setOpen(false);
    }, 140);
  };
  return (
    <Popover.Root
      open={open}
      onOpenChange={(next) => {
        // Click, keyboard, Escape and outside-click arrive here: that is a
        // deliberate open (pinned) or a close (unpinned).
        pinned.current = next;
        setOpen(next);
      }}
    >
      <Popover.Trigger asChild>
        <button
          type="button"
          className="cmp-pm"
          aria-label={label}
          onClick={(e) => {
            // A click while the hover preview is showing pins it open instead
            // of toggling it shut.
            if (open && !pinned.current) {
              e.preventDefault();
              pinned.current = true;
            }
          }}
          onPointerEnter={(e) => {
            if (e.pointerType !== "mouse") return;
            cancelClose();
            setOpen(true);
          }}
          onPointerLeave={(e) => {
            if (e.pointerType === "mouse") closeSoon();
          }}
        >
          <span aria-hidden="true">{glyph}</span>
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          className="citation-panel cmp-pm-pop"
          sideOffset={8}
          collisionPadding={16}
          // A hover preview must not steal focus; a deliberate open moves it in.
          onOpenAutoFocus={(e) => {
            if (!pinned.current) e.preventDefault();
          }}
          onPointerEnter={cancelClose}
          onPointerLeave={closeSoon}
        >
          <div className="flex items-start justify-between gap-6">
            <p className="eyebrow">{title}</p>
            <Popover.Close className="icon-button" aria-label="Close">
              <X />
            </Popover.Close>
          </div>
          <div className="cmp-pm-body">{children}</div>
          <Popover.Arrow className="fill-elevated" />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
