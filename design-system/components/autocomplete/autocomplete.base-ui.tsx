import { useRef } from "react";
import { Autocomplete as BaseAutocomplete } from "@base-ui/react/autocomplete";
import { useLabels } from "@/components/ui/pottery-provider";
import { cn, isComposing } from "@/lib/utils";
import { RegionPortal } from "@/lib/region-portal";

const text = { en: { empty: "No suggestions" }, ko: { empty: "추천 결과가 없어요" } };

export interface AutocompleteProps {
  items: string[];
  filter?: false | ((item: string, query: string) => boolean);
  limit?: number;
  renderOption?: (item: string) => React.ReactNode;
  isOptionDisabled?: (item: string) => boolean;
  status?: React.ReactNode;
  placeholder?: string;
  emptyText?: string;
  disabled?: boolean;
  /** The input's text, when controlled. Free text counts: the value need not be one of `items`. */
  value?: string;
  /** The input's text on first render, when uncontrolled. */
  defaultValue?: string;
  /** Called with the new text on every change: typing, picking an item, clearing. */
  onValueChange?: (value: string) => void;
  /** User edits for remote queries. IME drafts wait for compositionend. */
  onQueryChange?: (query: string) => void;
  /** Submits the text under this name in a form. */
  name?: string;
  required?: boolean;
  /** Open the popup on first render. */
  defaultOpen?: boolean;
  autoFocus?: boolean;
  className?: string;
  "aria-label"?: string;
}

export function Autocomplete({ items, placeholder, emptyText, className, disabled, defaultOpen, autoFocus, value, defaultValue, onValueChange, name, required, ...props }: AutocompleteProps) {
  const composing = useRef(false);
  const completed = useRef<string | null>(null);
  const l = useLabels(text, { empty: emptyText });
  return (
    <BaseAutocomplete.Root
      items={items}
      filter={props.filter === false ? null : props.filter}
      limit={props.limit}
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
        onCompositionStart={() => { composing.current = true; completed.current = null; }}
        onCompositionEnd={event => {
          composing.current = false;
          completed.current = event.currentTarget.value;
          props.onQueryChange?.(completed.current);
        }}
        onInput={event => {
          if (composing.current) return;
          const next = event.currentTarget.value;
          if (completed.current !== next) props.onQueryChange?.(next);
          completed.current = null;
        }}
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
      <RegionPortal of={BaseAutocomplete.Portal}>
        <BaseAutocomplete.Positioner className="cn-positioner" sideOffset={4}>
          <BaseAutocomplete.Popup className="cn-popup">
            {props.status != null ? <div role="status">{props.status}</div> : <BaseAutocomplete.Empty className="cn-empty">{l.empty}</BaseAutocomplete.Empty>}
            <BaseAutocomplete.List className="cn-list">
              {(item: string) => (
                <BaseAutocomplete.Item key={item} disabled={props.isOptionDisabled?.(item)} value={item} className="cn-item">
                  {props.renderOption ? props.renderOption(item) : item}
                </BaseAutocomplete.Item>
              )}
            </BaseAutocomplete.List>
          </BaseAutocomplete.Popup>
        </BaseAutocomplete.Positioner>
      </RegionPortal>
    </BaseAutocomplete.Root>
  );
}
