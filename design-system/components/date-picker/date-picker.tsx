import * as React from "react";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export interface DatePickerProps {
  value?: Date;
  onChange?: (date: Date | undefined) => void;
  placeholder?: string;
  disabled?: boolean;
  /** Open the calendar on first render. */
  defaultOpen?: boolean;
  autoFocus?: boolean;
  className?: string;
  "aria-label"?: string;
}

const format = (d: Date) => d.getFullYear() + ". " + (d.getMonth() + 1) + ". " + d.getDate() + ".";

export function DatePicker({ value, onChange, placeholder = "날짜 선택", disabled, defaultOpen = false, autoFocus, className, ...props }: DatePickerProps) {
  const [open, setOpen] = React.useState(defaultOpen);
  const [inner, setInner] = React.useState<Date | undefined>(value);
  const date = value ?? inner;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        data-slot="date-picker"
        disabled={disabled}
        autoFocus={autoFocus}
        // An aria-label replaces the visible text, so repeat the chosen date in it.
        aria-label={props["aria-label"] && date ? props["aria-label"] + ", " + format(date) : props["aria-label"]}
        className={cn("h-control-md w-full min-w-0 rounded-md border border-line-strong bg-surface px-sm text-body-sm text-fg transition-colors placeholder:text-fg-subtle focus-visible:outline-2 focus-visible:outline-offset-[-1px] focus-visible:outline-focus data-disabled:cursor-not-allowed data-disabled:bg-surface-muted data-disabled:text-fg-disabled data-invalid:border-danger-fg flex items-center justify-between text-left", !date && "text-fg-subtle", className)}
      >
        {date ? format(date) : placeholder}
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden className="text-fg-subtle">
          <rect x="2.5" y="3.5" width="11" height="10" rx="1.5" />
          <path d="M2.5 6.5h11M5.5 2v3M10.5 2v3" strokeLinecap="round" />
        </svg>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-sm" align="start">
        <Calendar
          mode="single"
          autoFocus
          selected={date}
          defaultMonth={date}
          onSelect={(d) => {
            setInner(d);
            onChange?.(d);
            setOpen(false);
          }}
        />
      </PopoverContent>
    </Popover>
  );
}
