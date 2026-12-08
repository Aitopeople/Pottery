import * as React from "react";
import { Calendar, type CalendarProps } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export interface DatePickerProps {
  value?: Date;
  onChange?: (date: Date | undefined) => void;
  placeholder?: string;
  disabled?: boolean;
  /** Marks the value as wrong: a danger border and `aria-invalid`. Inside an invalid Field the border shows on its own; pass this too so screen readers hear it. */
  invalid?: boolean;
  /** Open the calendar on first render. */
  defaultOpen?: boolean;
  autoFocus?: boolean;
  className?: string;
  "aria-label"?: string;
  /** Language of the calendar and of the date shown in the trigger, from `react-day-picker/locale`. English when unset. */
  locale?: CalendarProps["locale"];
}

const formatDate = (d: Date, locale: CalendarProps["locale"]) => new Intl.DateTimeFormat(locale?.code ?? "en-US", { dateStyle: "medium" }).format(d);

export function DatePicker({ value, onChange, placeholder = "Pick a date", locale, disabled, invalid, defaultOpen = false, autoFocus, className, ...props }: DatePickerProps) {
  const [open, setOpen] = React.useState(defaultOpen);
  const [inner, setInner] = React.useState<Date | undefined>(value);
  const date = value ?? inner;
  const format = (d: Date) => formatDate(d, locale);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        data-slot="date-picker"
        disabled={disabled}
        autoFocus={autoFocus}
        aria-invalid={invalid || undefined}
        data-invalid={invalid ? "" : undefined}
        // An aria-label replaces the visible text, so repeat the chosen date in it.
        aria-label={props["aria-label"] && date ? props["aria-label"] + ", " + format(date) : props["aria-label"]}
        className={cn("h-control-md w-full min-w-0 rounded-md border border-line-strong bg-surface px-sm text-body-sm text-fg transition-colors placeholder:text-fg-subtle focus-visible:outline-2 focus-visible:outline-offset-[-1px] focus-visible:outline-focus data-disabled:cursor-not-allowed data-disabled:bg-surface-muted data-disabled:text-fg-disabled data-invalid:border-danger-fg in-data-invalid:border-danger-fg flex items-center justify-between text-left", !date && "text-fg-subtle", className)}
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
          locale={locale}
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
