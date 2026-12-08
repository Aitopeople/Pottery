import * as React from "react";
import { Combobox as BaseCombobox } from "@base-ui/react/combobox";
import { cn } from "@/lib/utils";

const defaultLabels = { open: "Show options" };

export interface ComboboxOption {
  label: string;
  value: string;
}

export interface ComboboxProps {
  options: ComboboxOption[];
  placeholder?: string;
  emptyText?: string;
  defaultValue?: ComboboxOption | null;
  onValueChange?: (value: ComboboxOption | null) => void;
  disabled?: boolean;
  /** Open the popup on first render. */
  defaultOpen?: boolean;
  autoFocus?: boolean;
  /** Built-in text, English by default. Pass only the entries to change, e.g. in your product's language. */
  labels?: Partial<typeof defaultLabels>;
  className?: string;
  "aria-label"?: string;
}

export function Combobox({ options, placeholder, emptyText = "No matches", labels, className, onValueChange, defaultValue, disabled, defaultOpen, autoFocus, ...props }: ComboboxProps) {
  const l = { ...defaultLabels, ...labels };
  return (
    <BaseCombobox.Root items={options} defaultValue={defaultValue} disabled={disabled} defaultOpen={defaultOpen} onValueChange={(v) => onValueChange?.(v as ComboboxOption | null)} itemToStringLabel={(o: ComboboxOption) => o.label}>
      <BaseCombobox.InputGroup data-slot="combobox" className={cn("cn-group", className)}>
        <BaseCombobox.Input placeholder={placeholder} aria-label={props["aria-label"]} autoFocus={autoFocus} className="cn-input" />
        <BaseCombobox.Trigger className="cn-trigger" aria-label={l.open}>
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="m4 6 4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </BaseCombobox.Trigger>
      </BaseCombobox.InputGroup>
      <BaseCombobox.Portal>
        <BaseCombobox.Positioner className="cn-positioner" sideOffset={4}>
          <BaseCombobox.Popup className="cn-popup">
            <BaseCombobox.Empty className="cn-empty">{emptyText}</BaseCombobox.Empty>
            <BaseCombobox.List className="cn-list">
              {(option: ComboboxOption) => (
                <BaseCombobox.Item key={option.value} value={option} className="cn-item">
                  <BaseCombobox.ItemIndicator className="cn-indicator">
                    <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.75"><path d="M2.5 6.25 5 8.5l4.5-5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  </BaseCombobox.ItemIndicator>
                  <span className="col-start-2">{option.label}</span>
                </BaseCombobox.Item>
              )}
            </BaseCombobox.List>
          </BaseCombobox.Popup>
        </BaseCombobox.Positioner>
      </BaseCombobox.Portal>
    </BaseCombobox.Root>
  );
}
