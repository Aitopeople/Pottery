import * as React from "react";
import { Dialog as Base } from "@base-ui/react/dialog";
import { cn } from "@/lib/utils";

type WithClass<T> = Omit<T, "className"> & { className?: string };

export const Dialog = Base.Root;
export const DialogTrigger = Base.Trigger;
export const DialogClose = Base.Close;

// Native Tab scrolling can leave part of a control below a sticky action bar.
// Measure after the browser's focus scroll. Move just this dialog, never the page.
function revealFocus({ currentTarget: scroll, target }: React.FocusEvent<HTMLDivElement>) {
  if (scroll.scrollHeight <= scroll.clientHeight) return;
  requestAnimationFrame(() => {
    if (!scroll.contains(target) || !target.matches(":focus-visible")) return;
    const rect = target.getBoundingClientRect();
    let { top, bottom } = scroll.getBoundingClientRect();
    for (const bar of scroll.querySelectorAll<HTMLElement>("[data-dialog-edge]")) {
      if (bar.contains(target) || getComputedStyle(bar).position !== "sticky") continue;
      const edge = bar.getBoundingClientRect();
      if (bar.dataset.dialogEdge === "top") top = Math.max(top, edge.bottom);
      else bottom = Math.min(bottom, edge.top);
    }
    // A focus ring can extend beyond the border box, even when the box fits.
    const style = getComputedStyle(target);
    const ring = Math.max(0, (parseFloat(style.outlineWidth) || 0) + (parseFloat(style.outlineOffset) || 0));
    if (rect.top - ring >= top && rect.bottom + ring <= bottom) return;
    const space = bottom - top;
    if (space > 0) scroll.scrollTop += rect.top - top - Math.max(ring, (space - rect.height) / 2);
  });
}

export function DialogContent({
  className,
  children,
  flush = false,
  still = false,
  ...props
}: WithClass<React.ComponentProps<typeof Base.Popup>> & {
  /** No padding: the content runs to the dialog's edges (a command palette, an image). */
  flush?: boolean;
  /** Fade without scaling: for a dialog opened many times a day from the keyboard (a command palette). */
  still?: boolean;
}) {
  return (
    <Base.Portal>
      <Base.Backdrop className="fixed inset-0 bg-overlay transition-opacity duration-slow ease-out data-starting-style:opacity-0 data-ending-style:opacity-0 data-ending-style:duration-normal" />
      <Base.Viewport className="fixed inset-0 [container:pottery-dialog/size] flex items-center justify-center p-md">
        <Base.Popup data-slot="dialog" className={cn("flex max-h-full w-full max-w-[32rem] flex-col wrap-anywhere rounded-lg bg-surface text-fg shadow-lg outline-hidden transition-[opacity,scale] duration-slow ease-out data-starting-style:opacity-0 data-ending-style:opacity-0 data-ending-style:duration-normal", flush ? "overflow-y-auto overscroll-contain" : "p-sm md:p-lg", !still && "data-starting-style:scale-(--motion-scale-enter) data-ending-style:scale-(--motion-scale-enter)", className)} {...props}>
          {flush ? children : <div data-slot="dialog-scroll" className="min-h-0 -m-2xs p-2xs overflow-y-auto overscroll-contain" onFocusCapture={revealFocus}>{children}</div>}
        </Base.Popup>
      </Base.Viewport>
    </Base.Portal>
  );
}

export function DialogTitle({ className, ...props }: WithClass<React.ComponentProps<typeof Base.Title>>) {
  return <Base.Title data-dialog-edge="top" className={cn("[@container_pottery-dialog_(min-height:28rem)]:sticky top-0 z-1 bg-surface text-heading-sm font-semibold", className)} {...props} />;
}

export function DialogDescription({ className, ...props }: WithClass<React.ComponentProps<typeof Base.Description>>) {
  return <Base.Description className={cn("mt-xs text-body-sm text-fg-subtle", className)} {...props} />;
}

export function DialogFooter({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-dialog-edge="bottom" className={cn("[@container_pottery-dialog_(min-height:28rem)]:sticky bottom-0 z-1 mt-lg flex flex-wrap justify-end gap-sm bg-surface", className)} {...props} />;
}
