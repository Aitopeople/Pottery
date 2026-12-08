import * as React from "react";
import { Combobox as BaseCombobox } from "@base-ui/react/combobox";
import { cn } from "@/lib/utils";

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
  className?: string;
  "aria-label"?: string;
}

export function Combobox({ options, placeholder, emptyText = "찾는 항목이 없다", className, onValueChange, defaultValue, disabled, defaultOpen, autoFocus, ...props }: ComboboxProps) {
  return (
    <BaseCombobox.Root items={options} defaultValue={defaultValue} disabled={disabled} defaultOpen={defaultOpen} onValueChange={(v) => onValueChange?.(v as ComboboxOption | null)} itemToStringLabel={(o: ComboboxOption) => o.label}>
      <BaseCombobox.InputGroup data-slot="combobox" className={cn("cn-group", className)}>
        <BaseCombobox.Input placeholder={placeholder} aria-label={props["aria-label"]} autoFocus={autoFocus} className="cn-input" />
        <BaseCombobox.Trigger className="cn-trigger" aria-label="목록 열기">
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
                  <BaseCombobox.ItemIndicator className="cn-indicator">✓</BaseCombobox.ItemIndicator>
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
