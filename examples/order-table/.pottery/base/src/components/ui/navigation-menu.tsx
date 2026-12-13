import * as React from "react";
import { NavigationMenu as Base } from "@base-ui/react/navigation-menu";
import { cn } from "@/lib/utils";

type WithClass<T> = Omit<T, "className"> & { className?: string };

// Base UI 1.9 inserts temporary Tab stops on both sides of the portal. They redirect
// focus synchronously, but a tabbable node must not be aria-hidden. Keep the stops
// and their handlers, including the separate VoiceOver treatment. Only observe this menu.
function exposeTabStops(node: HTMLElement | null) {
  if (!node) return;
  const update = () => {
    for (const stop of node.querySelectorAll(':scope > [data-base-ui-focus-guard][tabindex="0"][aria-hidden="true"], :scope > li > [data-base-ui-focus-guard][tabindex="0"][aria-hidden="true"]')) {
      stop.removeAttribute("aria-hidden");
    }
  };
  update();
  const observer = new MutationObserver(update);
  observer.observe(node, { childList: true, subtree: true });
  return () => observer.disconnect();
}

export function NavigationMenu({ className, children, ...props }: WithClass<React.ComponentProps<typeof Base.Root>>) {
  return (
    <Base.Root data-slot="navigation-menu" className={className} {...props}>
      <Base.List ref={exposeTabStops} className="flex flex-wrap items-center gap-3xs">{children}</Base.List>
      <Base.Portal>
        <Base.Positioner className="z-10" sideOffset={6}>
          <Base.Popup ref={exposeTabStops} className="h-(--popup-height) w-(--popup-width) overflow-hidden origin-[var(--transform-origin)] rounded-md border border-line bg-surface text-fg shadow-md outline-hidden transition-[opacity,scale,translate] duration-fast ease-out data-starting-style:scale-(--motion-scale-enter) data-starting-style:opacity-0 data-[side=top]:data-starting-style:translate-y-(--motion-offset-enter) data-[side=bottom]:data-starting-style:-translate-y-(--motion-offset-enter) data-[side=left]:data-starting-style:translate-x-(--motion-offset-enter) data-[side=right]:data-starting-style:-translate-x-(--motion-offset-enter) data-ending-style:scale-(--motion-scale-enter) data-ending-style:opacity-0 data-ending-style:duration-instant">
            <Base.Viewport className="relative size-full" />
          </Base.Popup>
        </Base.Positioner>
      </Base.Portal>
    </Base.Root>
  );
}

export const NavigationMenuItem = Base.Item;

export function NavigationMenuTrigger({ className, children, ...props }: WithClass<React.ComponentProps<typeof Base.Trigger>>) {
  return (
    <Base.Trigger className={cn("inline-flex items-center gap-2xs rounded-md px-sm py-xs text-body-sm font-medium text-fg outline-hidden hover:bg-surface-muted data-popup-open:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus", className)} {...props}>
      {children}
      <Base.Icon className="flex text-fg-subtle">
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="m3 4.5 3 3 3-3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </Base.Icon>
    </Base.Trigger>
  );
}

export function NavigationMenuContent({ className, ...props }: WithClass<React.ComponentProps<typeof Base.Content>>) {
  return <Base.Content className={cn("grid w-[24rem] max-w-[min(var(--available-width),calc(100vw-2*var(--spacing-sm)))] max-h-(--available-height) grid-cols-[repeat(auto-fit,minmax(min(100%,10rem),1fr))] gap-xs overflow-y-auto overscroll-contain p-md wrap-anywhere", className)} {...props} />;
}

export function NavigationMenuLink({ className, ...props }: WithClass<React.ComponentProps<typeof Base.Link>>) {
  return <Base.Link className={cn("block rounded-md px-sm py-xs text-body-sm text-fg outline-hidden hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus", className)} {...props} />;
}
