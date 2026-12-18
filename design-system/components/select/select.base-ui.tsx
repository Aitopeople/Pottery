import * as React from "react";
import { Select as BaseSelect } from "@base-ui/react/select";
import { cn, exposePopupTabStops } from "@/lib/utils";

export interface SelectOption {
  /** Short value shown in the closed trigger and used for typeahead. */
  label: string;
  description?: string;
  icon?: React.ReactNode;
  value: string;
  disabled?: boolean;
}

export interface SelectProps {
  options: SelectOption[];
  size?: "sm" | "md" | "lg";
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null) => void;
  placeholder?: string;
  disabled?: boolean;
  /** Open the popup on first render. */
  defaultOpen?: boolean;
  autoFocus?: boolean;
  name?: string;
  id?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: React.AriaAttributes["aria-invalid"];
  className?: string;
}

export function Select({ options, placeholder = "Select", className, onValueChange, ...props }: SelectProps) {
  // With defaultOpen, the list and its temporary Tab stops mount before aria-controls is set.
  const trigger = React.useRef<HTMLButtonElement>(null);
  const popup = React.useCallback((el: HTMLElement | null) => exposePopupTabStops(el, trigger.current), []);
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
      <BaseSelect.Trigger ref={trigger} id={props.id} aria-labelledby={props["aria-labelledby"]} aria-describedby={props["aria-describedby"]} aria-invalid={props["aria-invalid"]} data-slot="select" data-size={props.size ?? "md"} aria-label={props["aria-label"]} autoFocus={props.autoFocus} className={cn("cn-trigger", className)}>
        <BaseSelect.Value className="cn-value" placeholder={placeholder} />
        <BaseSelect.Icon className="cn-icon">
          <svg className="size-icon-md shrink-0" viewBox="0 0 16 16" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="m5 6.5 3-3 3 3M5 9.5l3 3 3-3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </BaseSelect.Icon>
      </BaseSelect.Trigger>
      <BaseSelect.Portal>
        <BaseSelect.Positioner ref={popup} className="cn-positioner" sideOffset={4}>
          <BaseSelect.Popup data-slot="select-popup" className="cn-popup">
            <BaseSelect.List className="cn-list">
              {options.map((option) => (
                <BaseSelect.Item key={option.value} value={option.value} disabled={option.disabled} className="cn-item">
                  <BaseSelect.ItemIndicator className="cn-item-indicator">
                    <svg className="size-icon-sm shrink-0" viewBox="0 0 12 12" aria-hidden>
                      <path d="M2.5 6.25 5 8.5l4.5-5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
                    </svg>
                  </BaseSelect.ItemIndicator>
                  <span className="cn-item-text">
                    {option.icon && <span aria-hidden="true" className="cn-item-icon">{option.icon}</span>}
                    <BaseSelect.ItemText>{option.label}</BaseSelect.ItemText>
                    {option.description && <span className="cn-description">{option.description}</span>}
                  </span>
                </BaseSelect.Item>
              ))}
            </BaseSelect.List>
          </BaseSelect.Popup>
        </BaseSelect.Positioner>
      </BaseSelect.Portal>
    </BaseSelect.Root>
  );
}
