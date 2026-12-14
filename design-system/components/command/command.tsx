import * as React from "react";
import { Command as Cmdk, useCommandState } from "cmdk";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { cn, isComposing } from "@/lib/utils";

const defaultLabels = { list: "Suggestions" };
const LabelsContext = React.createContext(defaultLabels);

export interface CommandProps extends React.ComponentProps<typeof Cmdk> {
  /** Built-in text, English by default. Pass only the entries to change, e.g. in your product's language. */
  labels?: Partial<typeof defaultLabels>;
}

export function Command({ className, labels, onKeyDown, ...props }: CommandProps) {
  return (
    <LabelsContext.Provider value={{ ...defaultLabels, ...labels }}>
      <Cmdk
        data-slot="command"
        className={cn("flex w-full flex-col overflow-hidden rounded-lg border border-line bg-surface text-fg", className)}
        // cmdk ignores the Enter that commits an IME composition, but calls this handler first: keep
        // that Enter from it too, so a product's own Enter shortcut does not run on half-typed text.
        onKeyDown={(event) => {
          if (event.key === "Enter" && isComposing(event)) return;
          onKeyDown?.(event);
        }}
        {...props}
      />
    </LabelsContext.Provider>
  );
}

export function CommandInput({ className, onKeyDown, ...props }: React.ComponentProps<typeof Cmdk.Input>) {
  return (
    <Cmdk.Input
      onKeyDown={(event) => {
        if (event.key === "Enter" && isComposing(event)) return;
        onKeyDown?.(event);
      }}
      className={cn(
        "h-control-lg w-full border-b border-line bg-transparent px-md text-body-sm outline-hidden placeholder:text-fg-subtle focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-focus",
        className,
      )}
      {...props}
    />
  );
}

/** Named by `labels.list` of the enclosing Command ("Suggestions" by default); a `label` here wins. */
export function CommandList({ className, label, ...props }: React.ComponentProps<typeof Cmdk.List>) {
  const l = React.useContext(LabelsContext);
  return <Cmdk.List label={label ?? l.list} className={cn("max-h-[18rem] overflow-y-auto p-2xs", className)} {...props} />;
}

/**
 * Not cmdk's Empty: its role="presentation" leaves text directly in the listbox, which a listbox may
 * not contain (axe aria-required-children). A disabled option keeps the message inside the list and
 * reachable by screen readers; cmdk navigates `[cmdk-item]` only, so it is never highlighted.
 */
export function CommandEmpty({ className, ...props }: React.ComponentProps<"div">) {
  const empty = useCommandState((state) => state.filtered.count === 0);
  if (!empty) return null;
  return <div cmdk-empty="" role="option" aria-disabled="true" aria-selected="false" className={cn("px-sm py-md text-center text-body-sm text-fg-subtle", className)} {...props} />;
}

export function CommandGroup({ className, ...props }: React.ComponentProps<typeof Cmdk.Group>) {
  return <Cmdk.Group className={cn("[&_[cmdk-group-heading]]:px-sm [&_[cmdk-group-heading]]:py-2xs [&_[cmdk-group-heading]]:text-label-sm [&_[cmdk-group-heading]]:text-fg-subtle", className)} {...props} />;
}

export function CommandItem({ className, ...props }: React.ComponentProps<typeof Cmdk.Item>) {
  return <Cmdk.Item className={cn("flex cursor-default items-center gap-xs rounded-md px-sm py-xs text-body-sm forced-colors:data-[selected=true]:outline-2 forced-colors:data-[selected=true]:-outline-offset-2 select-none data-[selected=true]:bg-surface-muted data-[disabled=true]:text-fg-disabled", className)} {...props} />;
}

/**
 * Not cmdk's Separator: it renders role="separator", which a listbox may not contain (axe
 * aria-required-children). This is the same line, decorative and hidden while a search is typed.
 */
export function CommandSeparator({ className, alwaysRender, ...props }: React.ComponentProps<"div"> & { alwaysRender?: boolean }) {
  const searching = useCommandState((state) => state.search !== "");
  if (searching && !alwaysRender) return null;
  return <div cmdk-separator="" aria-hidden className={cn("my-2xs h-px bg-line", className)} {...props} />;
}

/**
 * Opens a command palette with ⌘K on macOS and Ctrl+K elsewhere: `useCommandShortcut(() => setOpen(true))`.
 * It only opens: while the palette is open, Ctrl+K is cmdk's "previous item" and Escape closes it.
 */
export function useCommandShortcut(onOpen: () => void, key = "k") {
  const latest = React.useRef(onOpen);
  latest.current = onOpen;
  React.useEffect(() => {
    const mac = /mac|iphone|ipad/i.test(navigator.platform);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== key || e.altKey || e.shiftKey || (mac ? !e.metaKey || e.ctrlKey : !e.ctrlKey || e.metaKey)) return;
      if (e.target instanceof Element && e.target.closest("[cmdk-root]")) return; // already in a palette
      e.preventDefault(); // the browser's own Ctrl+K focuses its search bar
      latest.current();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [key]);
}

export function CommandDialog({
  open,
  onOpenChange,
  label,
  labels,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Accessible name of the dialog and its search input. */
  label?: string;
  labels?: CommandProps["labels"];
  children: React.ReactNode;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent flush still aria-label={label}>
        <Command label={label} labels={labels}>
          {children}
        </Command>
      </DialogContent>
    </Dialog>
  );
}
