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
      <BaseAutocomplete.Input data-slot="autocomplete" placeholder={placeholder} aria-label={props["aria-label"]} autoFocus={autoFocus} className={cn("cn-input", className)} />
      <BaseAutocomplete.Portal>
        <BaseAutocomplete.Positioner className="cn-positioner" sideOffset={4}>
          <BaseAutocomplete.Popup className="cn-popup">
            <BaseAutocomplete.Empty className="cn-empty">{emptyText}</BaseAutocomplete.Empty>
            <BaseAutocomplete.List className="cn-list">
              {(item: string) => (
                <BaseAutocomplete.Item key={item} value={item} className="cn-item">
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
