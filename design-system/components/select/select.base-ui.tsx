import * as React from "react";
import { Select as BaseSelect } from "@base-ui/react/select";
import { useLabels } from "@/components/ui/pottery-provider";
import { cn } from "@/lib/utils";
import { RegionPortal } from "@/lib/region-portal";

const text = { en: { placeholder: "Select" }, ko: { placeholder: "선택" } };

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
  /** "Select" in the current language by default. */
  placeholder?: string;
  disabled?: boolean;
  /** The form cannot be submitted while nothing is chosen. */
  required?: boolean;
  /** Open the popup on first render. */
  defaultOpen?: boolean;
  autoFocus?: boolean;
  name?: string;
  id?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: React.AriaAttributes["aria-invalid"];
  renderOption?: (option: SelectOption) => React.ReactNode;
  unstyled?: boolean;
  triggerIcon?: React.ReactNode;
  itemIndicator?: React.ReactNode;
  classNames?: Partial<Record<"trigger" | "value" | "icon" | "positioner" | "popup" | "list" | "item" | "itemIndicator" | "itemText" | "itemIcon" | "description", string>>;
  className?: string;
}

export function Select({ options, placeholder: hint, unstyled, triggerIcon, itemIndicator, classNames, className, onValueChange, ...props }: SelectProps) {
  const { placeholder } = useLabels(text, { placeholder: hint });
  return (
    <BaseSelect.Root
      items={options}
      value={props.value}
      defaultValue={props.defaultValue}
      onValueChange={(value) => onValueChange?.(value as string | null)}
      disabled={props.disabled}
      defaultOpen={props.defaultOpen}
      name={props.name}
      required={props.required}
    >
      <BaseSelect.Trigger id={props.id} aria-labelledby={props["aria-labelledby"]} aria-describedby={props["aria-describedby"]} aria-invalid={props["aria-invalid"]} data-slot="select" data-size={props.size ?? "md"} aria-label={props["aria-label"]} autoFocus={props.autoFocus} className={cn(!unstyled && "cn-trigger", classNames?.trigger, className)}>
        <BaseSelect.Value className={cn(!unstyled && "cn-value", classNames?.value)} placeholder={placeholder} />
        <BaseSelect.Icon aria-hidden className={cn(!unstyled && "cn-icon", classNames?.icon)}>
          {triggerIcon === undefined ? <svg className={unstyled ? undefined : "size-icon-md shrink-0"} viewBox="0 0 16 16" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="m5 6.5 3-3 3 3M5 9.5l3 3 3-3" strokeLinecap="round" strokeLinejoin="round" />
          </svg> : triggerIcon}
        </BaseSelect.Icon>
      </BaseSelect.Trigger>
      <RegionPortal of={BaseSelect.Portal}>
        <BaseSelect.Positioner className={cn(!unstyled && "cn-positioner", classNames?.positioner)} sideOffset={4}>
          <BaseSelect.Popup data-slot="select-popup" className={cn(!unstyled && "cn-popup", classNames?.popup)}>
            <BaseSelect.List className={cn(!unstyled && "cn-list", classNames?.list)}>
              {options.map((option) => (
                <BaseSelect.Item key={option.value} value={option.value} label={option.label} disabled={option.disabled} className={cn(!unstyled && "cn-item", classNames?.item)}>
                  <BaseSelect.ItemIndicator aria-hidden className={cn(!unstyled && "cn-item-indicator", classNames?.itemIndicator)}>
                    {itemIndicator === undefined ? <svg className={unstyled ? undefined : "size-icon-sm shrink-0"} viewBox="0 0 12 12" aria-hidden>
                      <path d="M2.5 6.25 5 8.5l4.5-5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
                    </svg> : itemIndicator}
                  </BaseSelect.ItemIndicator>
                  <span className={cn(!unstyled && "cn-item-text", classNames?.itemText)}>
                    {option.icon && <span aria-hidden="true" className={cn(!unstyled && "cn-item-icon", classNames?.itemIcon)}>{option.icon}</span>}
                    <BaseSelect.ItemText>{props.renderOption ? props.renderOption(option) : option.label}</BaseSelect.ItemText>
                    {option.description && <span className={cn(!unstyled && "cn-description", classNames?.description)}>{option.description}</span>}
                  </span>
                </BaseSelect.Item>
              ))}
            </BaseSelect.List>
          </BaseSelect.Popup>
        </BaseSelect.Positioner>
      </RegionPortal>
    </BaseSelect.Root>
  );
}
