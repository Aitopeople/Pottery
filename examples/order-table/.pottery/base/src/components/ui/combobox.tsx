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
      <BaseCombobox.InputGroup data-slot="combobox" className={cn("relative w-full", className)}>
        <BaseCombobox.Input placeholder={placeholder} aria-label={props["aria-label"]} autoFocus={autoFocus} className="h-control-md w-full min-w-0 rounded-md border border-line-strong bg-surface px-sm text-body-sm text-fg transition-colors placeholder:text-fg-subtle focus-visible:outline-2 focus-visible:outline-offset-[-1px] focus-visible:outline-focus data-disabled:cursor-not-allowed data-disabled:bg-surface-muted data-disabled:text-fg-disabled data-invalid:border-danger-fg pr-xl" />
        <BaseCombobox.Trigger className="absolute top-0 right-0 flex h-full w-(--spacing-control-md) items-center justify-center text-fg-subtle" aria-label={l.open}>
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="m4 6 4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </BaseCombobox.Trigger>
      </BaseCombobox.InputGroup>
      <BaseCombobox.Portal>
        <BaseCombobox.Positioner className="z-10 outline-hidden" sideOffset={4}>
          <BaseCombobox.Popup className="w-(--anchor-width) py-2xs origin-[var(--transform-origin)] rounded-md border border-line bg-surface text-fg shadow-md outline-hidden transition-[scale,opacity] data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0">
            <BaseCombobox.Empty className="px-sm py-xs text-body-sm text-fg-subtle empty:hidden">{emptyText}</BaseCombobox.Empty>
            <BaseCombobox.List className="max-h-[16rem] overflow-y-auto">
              {(option: ComboboxOption) => (
                <BaseCombobox.Item key={option.value} value={option} className="grid grid-cols-[1rem_1fr] cursor-default items-center gap-xs px-sm py-xs text-body-sm outline-hidden select-none data-highlighted:bg-surface-muted data-disabled:text-fg-disabled">
                  <BaseCombobox.ItemIndicator className="col-start-1 text-primary">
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
