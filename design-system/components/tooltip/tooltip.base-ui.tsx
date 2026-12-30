import * as React from "react";
import { flushSync } from "react-dom";
import { Tooltip as Base } from "@base-ui/react/tooltip";
import { RegionPortal } from "@/lib/region-portal";

export interface TooltipProps {
  content: React.ReactNode;
  children: React.ReactElement;
  side?: "top" | "bottom" | "left" | "right";
  /** Hover delay in ms. Skipped when another tooltip is open or closed a moment ago. */
  delay?: number;
  closeDelay?: number;
}

// Every tooltip on the page is one delay group, so an app needs no provider around its toolbars.
const GROUP_MS = 400;
type Actions = React.RefObject<Base.Root.Actions | null>;
let shown: Actions | null = null;
let hiddenAt = -Infinity;

function hide(tooltip: Actions) {
  if (shown !== tooltip) return;
  shown = null;
  hiddenAt = performance.now();
}

export function Tooltip({ content, children, side = "top", delay = 300, closeDelay }: TooltipProps) {
  const actions = React.useRef<Base.Root.Actions | null>(null);
  const [instant, setInstant] = React.useState(false);
  React.useEffect(() => () => hide(actions), []);
  return (
    <Base.Root
      actionsRef={actions}
      onOpenChange={(open) => {
        if (!open) return hide(actions);
        const previous = shown;
        shown = actions;
        if (previous !== actions) previous?.current?.close();
      }}
    >
      <Base.Trigger
        render={children}
        delay={instant ? 0 : delay}
        closeDelay={closeDelay}
        onPointerEnter={() => {
          const next = shown !== null || performance.now() - hiddenAt < GROUP_MS;
          // Base UI reads the delay on the mouseenter that follows, before React would render.
          if (next !== instant) flushSync(() => setInstant(next));
        }}
      />
      <RegionPortal of={Base.Portal}>
        <Base.Positioner className="cn-positioner" side={side} sideOffset={6}>
          <Base.Popup data-slot="tooltip" data-instant={instant ? "delay" : undefined} className="cn-popup">
            {content}
          </Base.Popup>
        </Base.Positioner>
      </RegionPortal>
    </Base.Root>
  );
}
