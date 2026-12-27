import { useEffect, useRef, useState, type ReactNode } from "react";
import { Maximize2, X } from "lucide-react";

/**
 * A panel that stays COMPACT where it sits and opens full-screen on demand.
 *
 * Position, gap and the pit-stop timeline are glance data: a full-screen takeover every time
 * you look at them would be worse than the cramped view, so the compact one is still the
 * default and nothing about it changes. The expand is the escape hatch for when the race has
 * 70 laps and the phone has 341 usable pixels.
 *
 * Native <dialog>, not a library: it brings the backdrop, the top layer, Esc-to-close and
 * inert-ing the page behind it, and this repo has no dialog primitive to match (the citation
 * panel is a Radix popover, which is the wrong shape -- it is anchored and small).
 *
 * `expanded` lets a caller hand the big view different content, e.g. a wider canvas so laps
 * are not crushed together. Left out, the compact children are reused as they are.
 */
export function Expandable({
  title,
  children,
  expanded,
}: {
  /** Names what opens, for the dialog heading and the button's accessible name. */
  title: string;
  children: ReactNode;
  expanded?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    // showModal() throws if the dialog is already open, and close() on a closed one is a
    // no-op that still fires nothing -- so both are guarded by the element's own state
    // rather than by ours, which can drift when Esc closes it behind React's back.
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <>
      <div className="expandable">
        {/* Its OWN row, not an overlay on the corner of the panel. Floated over the content it
            sat on the lap scale and hid the last lap number -- a control that covers the data
            it is meant to help you read is worse than no control. */}
        <div className="expandable-bar">
          <button
            type="button"
            className="expand-button"
            onClick={() => setOpen(true)}
            aria-label={`Expand ${title}`}
          >
            <Maximize2 aria-hidden="true" />
            <span>Expand</span>
          </button>
        </div>
        {children}
      </div>
      <dialog
        ref={ref}
        className="expanded"
        aria-label={title}
        // Esc and the backdrop close the element directly; this is what tells React.
        onClose={() => setOpen(false)}
      >
        <div className="expanded-head">
          <p className="eyebrow">{title}</p>
          <button
            type="button"
            className="icon-button"
            onClick={() => setOpen(false)}
            aria-label={`Close ${title}`}
          >
            <X aria-hidden="true" />
          </button>
        </div>
        {/* Mounted only while open: a chart that measures itself reads 0x0 in a closed
            dialog and never recovers, so it must not exist until there is a box to fill. */}
        <div className="expanded-body">{open ? (expanded ?? children) : null}</div>
      </dialog>
    </>
  );
}
