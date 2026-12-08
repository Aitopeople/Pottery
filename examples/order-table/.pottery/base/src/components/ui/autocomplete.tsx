import * as React from "react";
import { Autocomplete as BaseAutocomplete } from "@base-ui/react/autocomplete";
import { cn } from "@/lib/utils";

export interface AutocompleteProps {
  items: string[];
  placeholder?: string;
  emptyText?: string;
  disabled?: boolean;
  /** Open the popup on first render. */
  defaultOpen?: boolean;
  autoFocus?: boolean;
  className?: string;
  "aria-label"?: string;
}

export function Autocomplete({ items, placeholder, emptyText = "No suggestions", className, disabled, defaultOpen, autoFocus, ...props }: AutocompleteProps) {
  return (
    <BaseAutocomplete.Root items={items} disabled={disabled} defaultOpen={defaultOpen}>
      <BaseAutocomplete.Input data-slot="autocomplete" placeholder={placeholder} aria-label={props["aria-label"]} autoFocus={autoFocus} className={cn("h-control-md w-full min-w-0 rounded-md border border-line-strong bg-surface px-sm text-body-sm text-fg transition-colors placeholder:text-fg-subtle focus-visible:outline-2 focus-visible:outline-offset-[-1px] focus-visible:outline-focus data-disabled:cursor-not-allowed data-disabled:bg-surface-muted data-disabled:text-fg-disabled data-invalid:border-danger-fg", className)} />
      <BaseAutocomplete.Portal>
        <BaseAutocomplete.Positioner className="z-10 outline-hidden" sideOffset={4}>
          <BaseAutocomplete.Popup className="w-(--anchor-width) py-2xs origin-[var(--transform-origin)] rounded-md border border-line bg-surface text-fg shadow-md outline-hidden transition-[scale,opacity] data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0">
            <BaseAutocomplete.Empty className="px-sm py-xs text-body-sm text-fg-subtle empty:hidden">{emptyText}</BaseAutocomplete.Empty>
            <BaseAutocomplete.List className="max-h-[16rem] overflow-y-auto">
              {(item: string) => (
                <BaseAutocomplete.Item key={item} value={item} className="flex cursor-default items-center gap-xs px-sm py-xs text-body-sm outline-hidden select-none data-highlighted:bg-surface-muted data-disabled:text-fg-disabled">
                  {item}
                </BaseAutocomplete.Item>
              )}
            </BaseAutocomplete.List>
          </BaseAutocomplete.Popup>
        </BaseAutocomplete.Positioner>
      </BaseAutocomplete.Portal>
    </BaseAutocomplete.Root>
  );
}
