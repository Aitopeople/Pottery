import * as React from "react";
import { Combobox as BaseCombobox } from "@base-ui/react/combobox";
import { cn, isComposing } from "@/lib/utils";

const defaultLabels = {
  open: "Show options",
  /** Name of the row of chips, with `multiple`. */
  selected: "Selected",
  /** Name of a chip's remove button, with `multiple`. */
  remove: (label: string) => `Remove ${label}`,
  /** Read after a chip's name, with `multiple`. */
  chipHint: "Press Backspace or Delete to remove",
  /** Read after the input's name when something is chosen, with `multiple`. */
  selectedCount: (count: number) => `${count} selected. From the start of the input, press Left Arrow to reach them`,
};

export type ComboboxLabels = typeof defaultLabels;

export interface ComboboxOption {
  label: string;
  value: string;
}

interface ComboboxBaseProps {
  options: ComboboxOption[];
  placeholder?: string;
  emptyText?: string;
  disabled?: boolean;
  /** Open the popup on first render. */
  defaultOpen?: boolean;
  autoFocus?: boolean;
  /** Built-in text, English by default. Pass only the entries to change, e.g. in your product's language. */
  labels?: Partial<ComboboxLabels>;
  className?: string;
  "aria-label"?: string;
}

export interface ComboboxSingleProps extends ComboboxBaseProps {
  multiple?: false;
  defaultValue?: ComboboxOption | null;
  onValueChange?: (value: ComboboxOption | null) => void;
}

export interface ComboboxMultipleProps extends ComboboxBaseProps {
  /** Pick several options; each shows as a chip in the input. */
  multiple: true;
  /** The chosen options' values, in the order they were picked, when controlled. */
  value?: string[];
  /** The chosen values on first render, when uncontrolled. */
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
}

export type ComboboxProps = ComboboxSingleProps | ComboboxMultipleProps;

// The Enter that commits a Korean (or any IME) composition only commits it. Base UI skips keyCode 229
// only, and a composing Enter can come with `isComposing` alone, so stop its handler here too.
const onInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement> & { preventBaseUIHandler: () => void }) => {
  if (event.key === "Enter" && isComposing(event)) event.preventBaseUIHandler();
};

const toLabel = (o: ComboboxOption) => o.label;
const sameOption = (a: ComboboxOption, b: ComboboxOption) => a.value === b.value;

export function Combobox(props: ComboboxProps) {
  return props.multiple ? <MultipleCombobox {...props} /> : <SingleCombobox {...props} />;
}

function SingleCombobox({ options, placeholder, emptyText = "No matches", labels, className, onValueChange, defaultValue, disabled, defaultOpen, autoFocus, ...props }: ComboboxSingleProps) {
  const l = { ...defaultLabels, ...labels };
  return (
    <BaseCombobox.Root
      items={options}
      defaultValue={defaultValue}
      disabled={disabled}
      defaultOpen={defaultOpen}
      onValueChange={(v) => onValueChange?.(v as ComboboxOption | null)}
      itemToStringLabel={toLabel}
      isItemEqualToValue={sameOption}
    >
      <BaseCombobox.InputGroup data-slot="combobox" className={cn("cn-group", className)}>
        <BaseCombobox.Input placeholder={placeholder} aria-label={props["aria-label"]} autoFocus={autoFocus} className="cn-input" onKeyDown={onInputKeyDown} />
        <ComboboxTrigger label={l.open} />
      </BaseCombobox.InputGroup>
      <ComboboxPopup emptyText={emptyText} />
    </BaseCombobox.Root>
  );
}

function MultipleCombobox({ options, placeholder, emptyText = "No matches", labels, className, value, defaultValue, onValueChange, disabled, defaultOpen, autoFocus, ...props }: ComboboxMultipleProps) {
  const l = { ...defaultLabels, ...labels };
  const [inner, setInner] = React.useState<string[]>(defaultValue ?? []);
  const values = value ?? inner;
  const chosen = values.map((v) => options.find((o) => o.value === v)).filter((o): o is ComboboxOption => o !== undefined);
  return (
    <BaseCombobox.Root
      multiple
      items={options}
      value={chosen}
      onValueChange={(next) => {
        const nextValues = (next as ComboboxOption[]).map((o) => o.value);
        setInner(nextValues);
        onValueChange?.(nextValues);
      }}
      // Picking several options is the point: keep the list open after each pick.
      onOpenChange={(open, details) => {
        if (!open && details.reason === "item-press") details.cancel();
      }}
      disabled={disabled}
      defaultOpen={defaultOpen}
      itemToStringLabel={toLabel}
      isItemEqualToValue={sameOption}
    >
      <BaseCombobox.InputGroup data-slot="combobox" data-multiple="" className={cn("cn-chips-group", className)}>
        <BaseCombobox.Chips className="cn-chips" aria-label={chosen.length > 0 ? l.selected : undefined}>
          {chosen.map((option) => (
            <BaseCombobox.Chip key={option.value} className="cn-chip" aria-description={l.chipHint}>
              <span className="cn-chip-label">{option.label}</span>
              <BaseCombobox.ChipRemove className="cn-chip-remove" aria-label={l.remove(option.label)}>
                <svg className="size-icon-sm shrink-0" viewBox="0 0 12 12" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="m3 3 6 6M9 3 3 9" strokeLinecap="round" />
                </svg>
              </BaseCombobox.ChipRemove>
            </BaseCombobox.Chip>
          ))}
          <BaseCombobox.Input
            placeholder={chosen.length > 0 ? undefined : placeholder}
            aria-label={props["aria-label"]}
            aria-description={chosen.length > 0 ? l.selectedCount(chosen.length) : undefined}
            autoFocus={autoFocus}
            className="cn-chips-input"
            onKeyDown={onInputKeyDown}
          />
        </BaseCombobox.Chips>
        <ComboboxTrigger label={l.open} />
      </BaseCombobox.InputGroup>
      <ComboboxPopup emptyText={emptyText} />
    </BaseCombobox.Root>
  );
}

function ComboboxTrigger({ label }: { label: string }) {
  return (
    <BaseCombobox.Trigger className="cn-trigger" aria-label={label}>
      <svg className="size-icon-md shrink-0" viewBox="0 0 16 16" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="m4 6 4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </BaseCombobox.Trigger>
  );
}

function ComboboxPopup({ emptyText }: { emptyText: string }) {
  return (
    <BaseCombobox.Portal>
      <BaseCombobox.Positioner className="cn-positioner" sideOffset={4}>
        <BaseCombobox.Popup className="cn-popup">
          <BaseCombobox.Empty className="cn-empty">{emptyText}</BaseCombobox.Empty>
          <BaseCombobox.List className="cn-list">
            {(option: ComboboxOption) => (
              <BaseCombobox.Item key={option.value} value={option} className="cn-item">
                <BaseCombobox.ItemIndicator className="cn-indicator">
                  <svg className="size-icon-sm shrink-0" viewBox="0 0 12 12" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.75"><path d="M2.5 6.25 5 8.5l4.5-5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </BaseCombobox.ItemIndicator>
                <span className="col-start-2">{option.label}</span>
              </BaseCombobox.Item>
            )}
          </BaseCombobox.List>
        </BaseCombobox.Popup>
      </BaseCombobox.Positioner>
    </BaseCombobox.Portal>
  );
}
