import * as React from "react";
import { Autocomplete as BaseAutocomplete } from "@base-ui/react/autocomplete";
import { cn } from "@/lib/utils";

export interface AutocompleteProps {
  items: string[];
  placeholder?: string;
  emptyText?: string;
  disabled?: boolean;
  /** The input's text, when controlled. Free text counts: the value need not be one of `items`. */
  value?: string;
  /** The input's text on first render, when uncontrolled. */
  defaultValue?: string;
  /** Called with the new text on every change: typing, picking an item, clearing. */
  onValueChange?: (value: string) => void;
  /** Submits the text under this name in a form. */
  name?: string;
  required?: boolean;
  /** Open the popup on first render. */
  defaultOpen?: boolean;
  autoFocus?: boolean;
  className?: string;
  "aria-label"?: string;
}

export function Autocomplete({ items, placeholder, emptyText = "No suggestions", className, disabled, defaultOpen, autoFocus, value, defaultValue, onValueChange, name, required, ...props }: AutocompleteProps) {
  return (
    <BaseAutocomplete.Root
      items={items}
      disabled={disabled}
      defaultOpen={defaultOpen}
      value={value}
      defaultValue={defaultValue}
      onValueChange={onValueChange && ((next) => onValueChange(next))}
      name={name}
      required={required}
    >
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
