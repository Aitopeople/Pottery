import * as React from "react";
import { useLabelableContext, useLabelableId } from "@base-ui/react/internals/labelable-provider";
import { Calendar, type CalendarProps } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export interface DatePickerProps {
  /** Pass undefined to clear a controlled date. Omit value to keep local state. */
  value?: Date;
  defaultValue?: Date;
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
  /** The earliest month the calendar reaches; the year list starts there. 100 years before this year by default. */
  startMonth?: Date;
  /** The latest month the calendar reaches; the year list ends there. 10 years after this year by default. */
  endMonth?: Date;
  /** `"dropdown"` (the default) puts a month and a year list in the caption, to jump years; `"label"` shows the month as text, for dates that are always near. */
  captionLayout?: "dropdown" | "label";
}

const formatDate = (d: Date, locale: CalendarProps["locale"]) => new Intl.DateTimeFormat(locale?.code ?? "en-US", { dateStyle: "medium" }).format(d);

/** January of the year `years` away from this one. */
const yearsFromNow = (years: number, edge: "start" | "end" = "start") => new Date(new Date().getFullYear() + years, edge === "start" ? 0 : 11, 1);

export function DatePicker(props: DatePickerProps) {
  const { value, defaultValue, onChange, placeholder = "Pick a date", locale, disabled, invalid, defaultOpen = false, autoFocus, className, startMonth, endMonth, captionLayout = "dropdown" } = props;
  const controlled = "value" in props;
  const [open, setOpen] = React.useState(defaultOpen);
  const [inner, setInner] = React.useState<Date | undefined>(defaultValue);
  const date = controlled ? value : inner;
  const format = (d: Date) => formatDate(d, locale);
  // Inside a Field, take the id FieldLabel's `htmlFor` points at, so clicking the label reaches the
  // trigger. The name always holds the visible text (WCAG 2.5.3): the label plus the chosen date, or the
  // placeholder while there is none.
  const id = useLabelableId();
  const { labelId, getDescriptionProps } = useLabelableContext();
  const valueId = React.useId();
  const ariaLabel = props["aria-label"];
  const shown = date ? format(date) : placeholder;
  const labelledBy = !ariaLabel && labelId ? labelId + " " + valueId : undefined;
  // An aria-label replaces the visible text, so repeat it, unless the label already says it ("Ship date" as both).
  const named = ariaLabel && !ariaLabel.toLowerCase().includes(shown.toLowerCase()) ? ariaLabel + ", " + shown : ariaLabel;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        {...getDescriptionProps({})}
        id={id}
        data-slot="date-picker"
        disabled={disabled}
        autoFocus={autoFocus}
        aria-invalid={invalid || undefined}
        data-invalid={invalid ? "" : undefined}
        aria-label={named}
        aria-labelledby={labelledBy}
        className={cn("min-h-control-md w-full min-w-0 rounded-md border border-line-strong bg-surface px-sm text-body-sm transition-colors placeholder:text-fg-subtle focus-visible:outline-2 focus-visible:outline-offset-[-1px] focus-visible:outline-focus data-disabled:cursor-not-allowed data-disabled:bg-surface-muted data-disabled:text-fg-disabled data-invalid:border-danger-fg in-data-invalid:border-danger-fg flex items-center justify-between text-left", date ? "text-fg" : "text-fg-subtle", className)}
      >
        <span id={valueId} className="min-w-0 wrap-anywhere">{shown}</span>
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden className="shrink-0 text-fg-subtle">
          <rect x="2.5" y="3.5" width="11" height="10" rx="1.5" />
          <path d="M2.5 6.5h11M5.5 2v3M10.5 2v3" strokeLinecap="round" />
        </svg>
      </PopoverTrigger>
      <PopoverContent fit align="start">
        <Calendar
          mode="single"
          locale={locale}
          autoFocus
          selected={date}
          defaultMonth={date}
          captionLayout={captionLayout}
          startMonth={startMonth ?? (captionLayout === "dropdown" ? yearsFromNow(-100) : undefined)}
          endMonth={endMonth ?? (captionLayout === "dropdown" ? yearsFromNow(10, "end") : undefined)}
          onSelect={(d) => {
            if (!controlled) setInner(d);
            onChange?.(d);
            setOpen(false);
          }}
        />
      </PopoverContent>
    </Popover>
  );
}
