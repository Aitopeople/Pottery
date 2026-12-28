import * as React from "react";
import { Field as BaseField } from "@base-ui/react/field";
import { Calendar, type CalendarProps } from "@/components/ui/calendar";
import { Button } from "@/components/ui/button";
import { FormValue, useFormReset } from "@/components/ui/form-value";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useLabels, useLocale } from "@/components/ui/pottery-provider";
import { languageOf } from "@/lib/format";
import { cn } from "@/lib/utils";

const text = { en: { placeholder: "Pick a date", clear: "Clear" }, ko: { placeholder: "날짜 선택", clear: "지우기" } };

const pad = (n: number) => String(n).padStart(2, "0");

export interface DatePickerProps {
  /** Pass undefined to clear a controlled date. Omit value to keep local state. */
  value?: Date;
  defaultValue?: Date;
  onChange?: (date: Date | undefined) => void;
  placeholder?: string;
  /** Submits the date as `"YYYY-MM-DD"` under this name in a form. */
  name?: string;
  /** Block submitting without a date, and leave out the Clear button. */
  required?: boolean;
  /** Built-in text, in the current language. Pass only the entries to change. */
  labels?: { clear?: string };
  disabled?: boolean;
  /** Marks the value as wrong: a danger border and `aria-invalid`. Inside an invalid Field the border shows on its own; pass this too so screen readers hear it. */
  invalid?: boolean;
  /** Open the calendar on first render. */
  defaultOpen?: boolean;
  autoFocus?: boolean;
  className?: string;
  classNames?: Partial<Record<"trigger" | "popup" | "calendar", string>>;
  "aria-label"?: string;
  /** Language of the calendar and of the date shown in the trigger, from `react-day-picker/locale`. The PotteryProvider's or the page's by default. */
  locale?: CalendarProps["locale"];
  /** The earliest month the calendar reaches; the year list starts there. 100 years before this year by default. */
  startMonth?: Date;
  /** The latest month the calendar reaches; the year list ends there. 10 years after this year by default. */
  endMonth?: Date;
  /** `"dropdown"` (the default) puts a month and a year list in the caption, to jump years; `"label"` shows the month as text, for dates that are always near. */
  captionLayout?: "dropdown" | "label";
}

/** January of the year `years` away from this one. */
const yearsFromNow = (years: number, edge: "start" | "end" = "start") => new Date(new Date().getFullYear() + years, edge === "start" ? 0 : 11, 1);

/** What a Field gives the control inside it: the id its label points at, and the ids of the label and the descriptions. */
type FieldIds = Pick<React.ComponentProps<"input">, "id" | "aria-labelledby" | "aria-describedby">;

export function DatePicker(props: DatePickerProps) {
  // Field.Control is Base UI's public way to read these ids. Disabled, it registers nothing with the form: FormValue does that.
  return <BaseField.Control disabled render={(ids) => <DatePickerControl {...props} ids={ids} />} />;
}

function DatePickerControl({ ids, ...props }: DatePickerProps & { ids: FieldIds }) {
  const { value, defaultValue, onChange, locale, name, required, labels, disabled, invalid, defaultOpen = false, autoFocus, className, classNames, startMonth, endMonth, captionLayout = "dropdown" } = props;
  const controlled = "value" in props;
  const [open, setOpen] = React.useState(defaultOpen);
  const [inner, setInner] = React.useState<Date | undefined>(defaultValue);
  const date = controlled ? value : inner;
  const trigger = React.useRef<HTMLButtonElement>(null);
  useFormReset(trigger, () => setInner(defaultValue));
  const choose = (next: Date | undefined) => {
    if (!controlled) setInner(next);
    // Pressing the chosen day again keeps it: nothing changed.
    if (next?.getTime() !== date?.getTime()) onChange?.(next);
    setOpen(false);
  };
  const language = useLocale(locale && languageOf(locale.code));
  const { placeholder, clear } = useLabels(text, { placeholder: props.placeholder, clear: labels?.clear }, language);
  const tag = locale?.code ?? (language === "ko" ? "ko-KR" : "en-US");
  // The chosen day is local midnight, so no time zone applies: one would move it to the day before.
  const format = (d: Date) => new Intl.DateTimeFormat(tag, { dateStyle: "medium" }).format(d);
  // Inside a Field, take the id FieldLabel's `htmlFor` points at, so clicking the label reaches the
  // trigger. The name always holds the visible text (WCAG 2.5.3): the label plus the chosen date, or the
  // placeholder while there is none.
  const labelId = ids["aria-labelledby"];
  const valueId = React.useId();
  const ariaLabel = props["aria-label"];
  const shown = date ? format(date) : placeholder;
  const labelledBy = !ariaLabel && labelId ? labelId + " " + valueId : undefined;
  // An aria-label replaces the visible text, so repeat it, unless the label already says it ("Ship date" as both).
  const named = ariaLabel && !ariaLabel.toLowerCase().includes(shown.toLowerCase()) ? ariaLabel + ", " + shown : ariaLabel;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <FormValue
        name={name}
        required={required}
        disabled={disabled}
        value={date ? [date.getFullYear(), pad(date.getMonth() + 1), pad(date.getDate())].join("-") : ""}
        onFocus={() => trigger.current?.focus()}
      />
      <PopoverTrigger
        ref={trigger}
        id={ids.id}
        aria-describedby={ids["aria-describedby"]}
        data-slot="date-picker"
        disabled={disabled}
        autoFocus={autoFocus}
        aria-invalid={invalid || undefined}
        data-invalid={invalid ? "" : undefined}
        aria-label={named}
        aria-labelledby={labelledBy}
        className={cn("min-h-control-md w-full min-w-0 rounded-md border border-line-strong bg-surface px-sm text-body-sm transition-colors placeholder:text-fg-subtle focus-visible:outline-2 focus-visible:outline-offset-[-1px] focus-visible:outline-focus data-disabled:cursor-not-allowed data-disabled:bg-surface-muted data-disabled:text-fg-disabled data-invalid:border-danger-fg in-data-invalid:border-danger-fg flex items-center justify-between text-left", date ? "text-fg" : "text-fg-subtle", className, classNames?.trigger)}
      >
        <span id={valueId} className="min-w-0 wrap-anywhere">{shown}</span>
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden className="shrink-0 text-fg-subtle">
          <rect x="2.5" y="3.5" width="11" height="10" rx="1.5" />
          <path d="M2.5 6.5h11M5.5 2v3M10.5 2v3" strokeLinecap="round" />
        </svg>
      </PopoverTrigger>
      <PopoverContent
        fit
        align="start"
        aria-label={ariaLabel ?? (labelId ? undefined : placeholder)}
        aria-labelledby={ariaLabel ? undefined : labelId}
        className={cn("flex flex-col gap-sm", classNames?.popup)}
      >
        <Calendar
          className={classNames?.calendar}
          mode="single"
          required
          locale={locale}
          autoFocus
          selected={date}
          defaultMonth={date}
          captionLayout={captionLayout}
          startMonth={startMonth ?? (captionLayout === "dropdown" ? yearsFromNow(-100) : undefined)}
          endMonth={endMonth ?? (captionLayout === "dropdown" ? yearsFromNow(10, "end") : undefined)}
          onSelect={choose}
        />
        {date && !required && (
          <Button variant="ghost" size="sm" className="self-end" onClick={() => choose(undefined)}>
            {clear}
          </Button>
        )}
      </PopoverContent>
    </Popover>
  );
}
