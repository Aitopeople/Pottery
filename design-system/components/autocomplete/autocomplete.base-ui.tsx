import * as React from "react";
import { Autocomplete as BaseAutocomplete } from "@base-ui/react/autocomplete";
import { cn, isComposing } from "@/lib/utils";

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
      <BaseAutocomplete.Input
        data-slot="autocomplete"
        placeholder={placeholder}
        aria-label={props["aria-label"]}
        autoFocus={autoFocus}
        className={cn("cn-input", className)}
        // The Enter that commits a Korean (or any IME) composition only commits it. Base UI skips
        // keyCode 229 only, and a composing Enter can come with `isComposing` alone, so stop its handler here too.
        onKeyDown={(event) => {
          if (event.key === "Enter" && isComposing(event)) event.preventBaseUIHandler();
        }}
      />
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
