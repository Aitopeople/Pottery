import * as React from "react";

type Target = React.RefObject<HTMLElement | null>;

function visible(node: HTMLElement | null): node is HTMLElement {
  return !!node?.getClientRects().length && getComputedStyle(node).visibility === "visible";
}

/** Observe the rendered wide target only while its narrow alternative is open.
 * Pass the return value to SheetContent.finalFocus. Use a focusable fallback. */
export function useNavigationHandoff(open: boolean, wide: Target, close: () => void) {
  React.useEffect(() => {
    const target = wide.current;
    if (!open || !target) return;
    const check = () => { if (visible(target)) close(); };
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", check);
      return () => window.removeEventListener("resize", check);
    }
    const observer = new ResizeObserver(check);
    observer.observe(target);
    return () => observer.disconnect();
  }, [open, wide, close]);

  return React.useCallback(() => focusDestination(wide), [wide]);
}

// Read the live target at dismissal, after the layout has switched.
function focusDestination(wide: Target) {
  const root = wide.current;
  if (!visible(root)) return true;
  const candidate = (selector: string) => Array.from(root.querySelectorAll<HTMLElement>(selector))
    .find(node => visible(node) && !node.closest("[inert]") && !node.matches(":disabled,[aria-disabled=true]") &&
      node.matches("a[href],button,input,select,textarea,[tabindex]"));
  const destination = candidate('[aria-current]:not([aria-current="false"]),[aria-selected="true"]') ??
    candidate('a[href],button,[tabindex="0"]') ?? root;
  // Dialog dismissal may prevent scrolling even when the selected row is clipped.
  requestAnimationFrame(() => {
    if (destination.matches(":focus")) destination.scrollIntoView?.({ block: "nearest", inline: "nearest" });
  });
  return destination;
}
