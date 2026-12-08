import * as React from "react";
import { Select as BaseSelect } from "@base-ui/react/select";
import { cn } from "@/lib/utils";

export interface SelectOption {
  label: string;
  value: string;
  disabled?: boolean;
}

export interface SelectProps {
  options: SelectOption[];
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null) => void;
  placeholder?: string;
  disabled?: boolean;
  /** Open the popup on first render. */
  defaultOpen?: boolean;
  autoFocus?: boolean;
  name?: string;
  "aria-label"?: string;
  className?: string;
}

export function Select({ options, placeholder = "Select", className, onValueChange, ...props }: SelectProps) {
  return (
    <BaseSelect.Root
      items={options}
      value={props.value}
      defaultValue={props.defaultValue}
      onValueChange={(value) => onValueChange?.(value as string | null)}
      disabled={props.disabled}
      defaultOpen={props.defaultOpen}
      name={props.name}
    >
      <BaseSelect.Trigger data-slot="select" aria-label={props["aria-label"]} autoFocus={props.autoFocus} className={cn("flex h-control-md min-w-[10rem] items-center justify-between gap-sm rounded-(--select-radius) border border-line-strong bg-surface px-sm text-body-sm text-fg select-none transition-colors hover:not-data-disabled:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-[-1px] focus-visible:outline-focus data-disabled:cursor-not-allowed data-disabled:opacity-50 data-invalid:border-danger-fg", className)}>
        <BaseSelect.Value className="truncate data-placeholder:text-fg-subtle" placeholder={placeholder} />
        <BaseSelect.Icon className="flex text-fg-subtle">
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="m5 6.5 3-3 3 3M5 9.5l3 3 3-3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </BaseSelect.Icon>
      </BaseSelect.Trigger>
      <BaseSelect.Portal>
        <BaseSelect.Positioner className="z-10 outline-hidden select-none" sideOffset={4}>
          <BaseSelect.Popup className="min-w-[var(--anchor-width)] origin-[var(--transform-origin)] rounded-md border border-line bg-surface py-2xs text-fg shadow-md outline-hidden transition-[opacity,scale,translate] duration-fast ease-out not-data-[side=none]:data-starting-style:scale-(--motion-scale-enter) data-starting-style:opacity-0 data-[side=top]:data-starting-style:translate-y-(--motion-offset-enter) data-[side=bottom]:data-starting-style:-translate-y-(--motion-offset-enter) data-[side=left]:data-starting-style:translate-x-(--motion-offset-enter) data-[side=right]:data-starting-style:-translate-x-(--motion-offset-enter) not-data-[side=none]:data-ending-style:scale-(--motion-scale-enter) data-ending-style:opacity-0 data-ending-style:duration-instant">
            <BaseSelect.List className="relative max-h-[var(--available-height)] overflow-y-auto">
              {options.map((option) => (
                <BaseSelect.Item key={option.value} value={option.value} disabled={option.disabled} className="grid cursor-default grid-cols-[1rem_1fr] items-center gap-xs px-sm py-xs text-body-sm outline-hidden select-none data-highlighted:bg-surface-muted data-disabled:text-fg-disabled">
                  <BaseSelect.ItemIndicator className="col-start-1 text-primary">
                    <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden>
                      <path d="M2.5 6.25 5 8.5l4.5-5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
                    </svg>
                  </BaseSelect.ItemIndicator>
                  <BaseSelect.ItemText className="col-start-2">{option.label}</BaseSelect.ItemText>
                </BaseSelect.Item>
              ))}
            </BaseSelect.List>
          </BaseSelect.Popup>
        </BaseSelect.Positioner>
      </BaseSelect.Portal>
    </BaseSelect.Root>
  );
}
