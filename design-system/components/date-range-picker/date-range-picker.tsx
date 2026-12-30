import { Calendar as CalendarIcon } from "lucide-react";
import { PotteryIcon } from "@/lib/pottery-icons";
import * as React from "react";
import { Field as BaseField } from "@base-ui/react/field";
import { Button } from "@/components/ui/button";
import { Calendar, type CalendarProps } from "@/components/ui/calendar";
import { FormValue, useFormReset } from "@/components/ui/form-value";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select } from "@/components/ui/select";
import { useLabels, useLocale, useTimeZone } from "@/components/ui/pottery-provider";
import { calendarDay, formatRange, languageOf, type FormatLocale } from "@/lib/format";
import { cn, isComposing } from "@/lib/utils";

const defaultLabels = {
  placeholder: "Pick a period",
  /** Name of the group of preset buttons. */
  presets: "Quick periods",
  today: "Today",
  yesterday: "Yesterday",
  last7: "Last 7 days",
  last30: "Last 30 days",
  thisMonth: "This month",
  lastMonth: "Last month",
  from: "Start date",
  to: "End date",
  /** Shown in the empty date inputs: the format they read. */
  format: "YYYY-MM-DD",
  invalid: "Enter a date like 2026-12-09",
  endBeforeStart: "The end date is before the start date",
  missingFrom: "Enter a start date too",
  missingTo: "Enter an end date too",
  /** A typed date outside `startMonth` to `endMonth`. */
  outOfRange: "This date is outside the period you can pick",
  /** Name of the basis list. */
  basis: "Date basis",
  clear: "Clear",
};

export type DateRangePickerLabels = typeof defaultLabels;

const allLabels: Record<FormatLocale, DateRangePickerLabels> = {
  en: defaultLabels,
  ko: {
    placeholder: "기간 선택",
    presets: "빠른 기간",
    today: "오늘",
    yesterday: "어제",
    last7: "최근 7일",
    last30: "최근 30일",
    thisMonth: "이번 달",
    lastMonth: "지난달",
    from: "시작일",
    to: "종료일",
    format: "YYYY-MM-DD",
    invalid: "2026-12-09처럼 입력해 주세요",
    endBeforeStart: "종료일이 시작일보다 빨라요",
    missingFrom: "시작일도 입력해 주세요",
    missingTo: "종료일도 입력해 주세요",
    outOfRange: "고를 수 있는 기간을 벗어난 날짜예요",
    basis: "날짜 기준",
    clear: "지우기",
  },
};

/** A period, both ends included, each at local midnight. */
export interface DateRangeValue {
  from: Date;
  to: Date;
}

export interface DateRangePreset {
  label: string;
  /** The period this preset picks, relative to today. */
  range: (today: Date) => DateRangeValue;
}

export interface DateRangeBasis {
  /** Which date the period uses, such as creation or last update. */
  options: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
}

export interface DateRangePickerProps {
  minDate?: Date;
  maxDate?: Date;
  isDateDisabled?: (day: Date) => boolean;
  /** Check inner days too. Opt in for spans that cannot cross unavailable days. */
  excludeDisabled?: boolean;
  calendarProps?: Pick<CalendarProps, "components" | "classNames" | "numberOfMonths" | "showOutsideDays" | "weekStartsOn" | "footer" | "modifiers" | "modifiersClassNames">;
  /** Return a localized error, or nothing for a valid interval. */
  validateRange?: (range: DateRangeValue) => string | undefined;
  /** The chosen period, when controlled. Explicit null or undefined clears it. */
  value?: DateRangeValue | null;
  /** The period on first render, when uncontrolled. */
  defaultValue?: DateRangeValue | null;
  /** Called with the new period when one is picked, typed or cleared. */
  onChange?: (value: DateRangeValue | null) => void;
  /** Keep outside dismissal independent of explicit calendar, preset and Enter choices. */
  commitOnDismiss?: boolean;
  /** Typed values only. Form submission always uses calendar dates. */
  inputFormat?: {
    format: (date: Date) => string;
    parse: (text: string) => Date | null;
    placeholder: string;
    inputMode?: "numeric" | "text";
  };
  /** `"default"`: today, yesterday, last 7 and 30 days, this month, last month. Or your own list. None when unset. */
  presets?: "default" | DateRangePreset[];
  /** A list in front of the period that says which date it is counted on. */
  basis?: DateRangeBasis;
  /** "Today" for the presets and the calendar. The current date in the PotteryProvider's time zone by default. */
  today?: Date;
  /** Language of the calendar, from `react-day-picker/locale`; the trigger's dates and the built-in text follow it (Korean for a `ko` locale). The PotteryProvider's or the page's by default. */
  locale?: CalendarProps["locale"];
  /** The earliest month the calendar reaches; the year list starts there and an earlier typed date is refused. 100 years before this year by default. */
  startMonth?: Date;
  /** The latest month the calendar reaches; the year list ends there and a later typed date is refused. 10 years after this year by default. */
  endMonth?: Date;
  /** Submit the two dates as `"YYYY-MM-DD"` under these names in a form. */
  fromName?: string;
  toName?: string;
  /** Block submitting without a period, and leave out the Clear button. */
  required?: boolean;
  disabled?: boolean;
  /** Marks the value as wrong: a danger border and `aria-invalid`. */
  invalid?: boolean;
  /** Open the popover on first render. */
  defaultOpen?: boolean;
  autoFocus?: boolean;
  /** Built-in text, in the current language. Pass only the entries to change. */
  labels?: Partial<DateRangePickerLabels>;
  className?: string;
  classNames?: Partial<Record<"trigger" | "popup" | "calendar", string>>;
  "aria-label"?: string;
}

const day = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const sameDay = (a: Date | undefined, b: Date | undefined) => !!a && !!b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
const sameRange = (a: DateRangeValue | null | undefined, b: DateRangeValue | null | undefined) => !!a && !!b && sameDay(a.from, b.from) && sameDay(a.to, b.to);
const yearsFromNow = (years: number, edge: "start" | "end") => new Date(new Date().getFullYear() + years, edge === "start" ? 0 : 11, 1);

function defaultPresets(l: DateRangePickerLabels): DateRangePreset[] {
  return [
    { label: l.today, range: (t) => ({ from: t, to: t }) },
    { label: l.yesterday, range: (t) => ({ from: addDays(t, -1), to: addDays(t, -1) }) },
    { label: l.last7, range: (t) => ({ from: addDays(t, -6), to: t }) },
    { label: l.last30, range: (t) => ({ from: addDays(t, -29), to: t }) },
    { label: l.thisMonth, range: (t) => ({ from: new Date(t.getFullYear(), t.getMonth(), 1), to: t }) },
    { label: l.lastMonth, range: (t) => ({ from: new Date(t.getFullYear(), t.getMonth() - 1, 1), to: new Date(t.getFullYear(), t.getMonth(), 0) }) },
  ];
}

const pad = (n: number) => String(n).padStart(2, "0");

/** The date inputs' text: year, month and day with hyphens, the same in every language, so it is never ambiguous. */
function toInputText(d: Date | undefined): string {
  return d ? [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join("-") : "";
}

/**
 * A typed date: 2026-12-09, 2026.12.9, 2026. 12. 9., 2026/12/09 or 20261209. `null` when the text is
 * not a date, `undefined` when it is empty.
 */
export function parseDateInput(text: string): Date | null | undefined {
  const t = text.trim();
  if (t === "") return undefined;
  const m = /^(\d{4})\s*[-./]\s*(\d{1,2})\s*[-./]\s*(\d{1,2})\.?$/.exec(t) ?? /^(\d{4})(\d{2})(\d{2})$/.exec(t);
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(y, mo - 1, d);
  return date.getFullYear() === y && date.getMonth() === mo - 1 && date.getDate() === d ? date : null;
}

/** What a Field gives the control inside it: the id its label points at, and the ids of the label and the descriptions. */
type FieldIds = Pick<React.ComponentProps<"input">, "id" | "aria-labelledby" | "aria-describedby">;

export function DateRangePicker(props: DateRangePickerProps) {
  // Field.Control is Base UI's public way to read these ids. Disabled, it registers nothing with the form: FormValue does that.
  return <BaseField.Control disabled render={(ids) => <DateRangePickerControl {...props} ids={ids} />} />;
}

function DateRangePickerControl({ ids, ...props }: DateRangePickerProps & { ids: FieldIds }) {
  const {
    value,
    defaultValue = null,
    onChange,
    commitOnDismiss = true,
    presets,
    basis,
    today: todayProp,
    locale,
    startMonth,
    endMonth,
    fromName,
    toName,
    required,
    disabled,
    invalid,
    defaultOpen = false,
    autoFocus,
    labels,
    className,
    classNames,
  } = props;
  const controlled = "value" in props;
  const lang: FormatLocale = useLocale(locale && languageOf(locale.code));
  const l = useLabels(allLabels, labels, lang);
  const timeZone = useTimeZone();
  const today = todayProp ? day(todayProp) : calendarDay(new Date(), timeZone);
  const presetList = presets === "default" ? defaultPresets(l) : (presets ?? []);

  const [open, setOpen] = React.useState(defaultOpen);
  const [inner, setInner] = React.useState<DateRangeValue | null>(defaultValue);
  const range = controlled ? (value ?? null) : inner;
  // While picking in the calendar the start may be chosen and the end not yet.
  const [draft, setDraft] = React.useState<{ from?: Date; to?: Date }>(range ?? {});
  const [month, setMonth] = React.useState<Date>(range?.from ?? today);
  const formatInput = (date?: Date) => date && props.inputFormat ? props.inputFormat.format(date) : toInputText(date);
  const parseInput = (text: string) => {
    if (!props.inputFormat) return parseDateInput(text);
    if (!text.trim()) return undefined;
    const date = props.inputFormat.parse(text.trim());
    return date && Number.isFinite(date.getTime()) ? new Date(date.getFullYear(), date.getMonth(), date.getDate()) : null;
  };
  const [fromText, setFromText] = React.useState(formatInput(range?.from));
  const [toText, setToText] = React.useState(formatInput(range?.to));
  const [error, setError] = React.useState<{ field: "from" | "to"; message: string } | null>(null);

  const showRange = (r: DateRangeValue | null) => {
    setDraft(r ?? {});
    setFromText(formatInput(r?.from));
    setToText(formatInput(r?.to));
    setError(null);
    if (r) setMonth(r.from);
  };
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const fromInput = React.useRef<HTMLInputElement>(null);
  const toInput = React.useRef<HTMLInputElement>(null);
  useFormReset(triggerRef, () => {
    if (controlled) return;
    setInner(defaultValue);
    showRange(defaultValue);
  });
  // An external reset while the popover is open must also clear the inputs. Otherwise closing
  // the popover would commit the old dates again. Equal dates in a new object preserve edits.
  const [previousRange, setPreviousRange] = React.useState(range);
  if (previousRange !== range && !sameRange(previousRange, range)) {
    setPreviousRange(range);
    if (controlled && open) showRange(range);
  }
  const outside = (d: Date | undefined) => !!d && (
    !Number.isFinite(d.getTime()) ||
    (!!props.minDate && day(d) < day(props.minDate)) ||
    (!!props.maxDate && day(d) > day(props.maxDate)) || !!props.isDateDisabled?.(d) ||
    (!!startMonth && d < new Date(startMonth.getFullYear(), startMonth.getMonth(), 1)) ||
    (!!endMonth && d >= new Date(endMonth.getFullYear(), endMonth.getMonth() + 1, 1))
  );
  const issue = (value: DateRangeValue) => {
    const { from, to } = value;
    if (outside(from) || outside(to)) return l.outOfRange;
    if (from > to) return l.endBeforeStart;
    const error = props.validateRange?.(value);
    if (error) return error;
    if (props.excludeDisabled && props.isDateDisabled) {
      for (let d = addDays(from, 1); d < to; d = addDays(d, 1)) {
        if (props.isDateDisabled(d)) return l.outOfRange;
      }
    }
  };
  const commit = (r: DateRangeValue | null, close: boolean) => {
    const problem = r && issue(r);
    if (problem) {
      setError({ field: "to", message: problem });
      return;
    }
    if (!controlled) setInner(r);
    showRange(r);
    onChange?.(r);
    if (close) setOpen(false);
  };
  /**
   * Read both inputs. A period they make is committed when `apply` is set (Enter, or closing the
   * popover other than with Escape); a start alone shows in the calendar. Returns the period, if any.
   */
  const readTyped = (apply: boolean, close: boolean): DateRangeValue | null => {
    const from = parseInput(fromText);
    const to = parseInput(toText);
    if (from === null || to === null) {
      setError({ field: from === null ? "from" : "to", message: l.invalid });
      return null;
    }
    if (outside(from) || outside(to)) {
      setError({ field: outside(from) ? "from" : "to", message: l.outOfRange });
      return null;
    }
    if (from && to && to < from) {
      setError({ field: "to", message: l.endBeforeStart });
      return null;
    }
    setError(null);
    if (!from) return null;
    setMonth(from);
    if (!to) {
      setDraft({ from });
      return null;
    }
    const problem = issue({ from, to });
    if (problem) {
      setError({ field: "to", message: problem });
      return null;
    }
    if (apply && !sameRange(range, { from, to })) commit({ from, to }, close);
    else if (close) setOpen(false);
    else setDraft({ from, to });
    return { from, to };
  };
  const warned = React.useRef<string | null>(null);
  const onOpenChange = (next: boolean, details: { reason: string }) => {
    // Each opening starts from the chosen period, not from a half-picked one. Closing keeps a period
    // typed into the inputs, unless it was Escape, which leaves the period as it was.
    if (next) showRange(range);
    else if (commitOnDismiss && details.reason !== "escape-key" && !readTyped(true, false) && (fromText.trim() || toText.trim())) {
      // Closing now would drop what was typed. Say what is missing and stay open, once: closing again lets go.
      const typed = `${fromText}|${toText}`;
      if (warned.current !== typed) {
        warned.current = typed;
        const from = parseInput(fromText);
        const to = parseInput(toText);
        const field = !from ? "from" : "to";
        if (from === undefined && to) setError({ field, message: l.missingFrom });
        else if (from && to === undefined) setError({ field, message: l.missingTo });
        (field === "from" ? fromInput : toInput).current?.focus();
        return;
      }
    }
    warned.current = null;
    setOpen(next);
  };

  const onInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Enter" || isComposing(event)) return;
    event.preventDefault();
    readTyped(true, true);
  };

  const labelId = ids["aria-labelledby"];
  const valueId = React.useId();
  const errorId = React.useId();
  const text = range ? formatRange(range.from, range.to, { locale: lang }) : undefined;
  // The name always holds the visible text (WCAG 2.5.3): the period, or the placeholder.
  const ariaLabel = props["aria-label"];
  const labelledBy = !ariaLabel && labelId ? labelId + " " + valueId : undefined;

  const trigger = (
    <PopoverTrigger
      ref={triggerRef}
      id={ids.id}
      aria-describedby={ids["aria-describedby"]}
      data-slot={basis ? undefined : "date-range-picker"}
      disabled={disabled}
      autoFocus={autoFocus}
      aria-invalid={invalid || undefined}
      data-invalid={invalid ? "" : undefined}
      // An aria-label replaces the visible text, so repeat it: the chosen period, or the placeholder.
      aria-label={ariaLabel ? ariaLabel + ", " + (text ?? l.placeholder) : undefined}
      aria-labelledby={labelledBy}
      className={cn(
        "flex min-h-control-md min-w-0 items-center justify-between gap-xs rounded-md border border-line-strong bg-surface px-sm text-left text-body-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-1px] focus-visible:outline-focus data-disabled:cursor-not-allowed data-disabled:bg-surface-muted data-disabled:text-fg-disabled data-invalid:border-danger-fg in-data-invalid:border-danger-fg",
        text ? "text-fg" : "text-fg-subtle",
        // Beside the basis list it keeps room for a period: below 13rem it wraps under the list, full width.
        basis ? "grow basis-[13rem]" : "w-full",
        !basis && className,
        classNames?.trigger,
      )}
    >
      <span id={valueId} className="min-w-0 wrap-anywhere">
        {text ?? l.placeholder}
      </span>
      <PotteryIcon name="calendar" glyph={CalendarIcon} className="shrink-0 text-fg-subtle" />
    </PopoverTrigger>
  );

  const popover = (
    <Popover open={open} onOpenChange={onOpenChange}>
      <FormValue name={fromName} required={required} disabled={disabled} value={toInputText(range?.from)} onFocus={() => triggerRef.current?.focus()} />
      {toName && <input type="hidden" name={toName} value={toInputText(range?.to)} disabled={disabled} />}
      {trigger}
      <PopoverContent
        fit
        align="start"
        aria-label={ariaLabel ?? (labelId ? undefined : l.placeholder)}
        aria-labelledby={ariaLabel ? undefined : labelId}
        className={cn("max-h-(--available-height) max-w-(--available-width) overflow-auto", classNames?.popup)}
      >
        {/* Use the calendar width for the column, letting presets wrap above it on a phone. */}
        <div className="flex w-min max-w-full flex-col gap-sm md:flex-row">
          {presetList.length > 0 && (
            <div role="group" aria-label={l.presets} className="flex flex-wrap gap-2xs md:w-[8.5rem] md:flex-col md:flex-nowrap">
              {presetList.map((preset) => {
                const r = preset.range(today);
                return (
                  <Button key={preset.label} disabled={!!issue(r)} variant="ghost" size="sm" aria-pressed={sameRange(range, r)} onClick={() => commit(r, true)}>
                    {/* Left-aligned in the column: the label fills the button instead of overriding its centring. */}
                    <span className="w-full text-start">{preset.label}</span>
                  </Button>
                );
              })}
            </div>
          )}
          <div className="@container flex w-[calc(7*var(--spacing-control-md))] max-w-full min-w-0 flex-col gap-sm">
            <div className="grid grid-cols-1 @min-[17rem]:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2xs">
              <Input
                ref={fromInput}
                aria-label={l.from}
                placeholder={props.inputFormat?.placeholder ?? l.format}
                inputMode={props.inputFormat?.inputMode ?? "numeric"}
                autoComplete="off"
                value={fromText}
                aria-invalid={error?.field === "from" || undefined}
                aria-describedby={error?.field === "from" ? errorId : undefined}
                onValueChange={(v) => setFromText(v)}
                onBlur={() => readTyped(false, false)}
                onKeyDown={onInputKeyDown}
              />
              <span aria-hidden className="hidden text-body-sm text-fg-subtle @min-[17rem]:inline">
                –
              </span>
              <Input
                ref={toInput}
                aria-label={l.to}
                placeholder={props.inputFormat?.placeholder ?? l.format}
                inputMode={props.inputFormat?.inputMode ?? "numeric"}
                autoComplete="off"
                value={toText}
                aria-invalid={error?.field === "to" || undefined}
                aria-describedby={error?.field === "to" ? errorId : undefined}
                onValueChange={(v) => setToText(v)}
                onBlur={() => readTyped(false, false)}
                onKeyDown={onInputKeyDown}
              />
            </div>
            <p id={errorId} aria-live="polite" className="text-label-sm text-danger-fg wrap-anywhere empty:hidden">
              {error?.message}
            </p>
            <div className="min-w-0">
              <Calendar
                {...props.calendarProps}
                disabled={outside}
                className={classNames?.calendar}
                mode="range"
                locale={locale}
                today={today}
                month={month}
                onMonthChange={setMonth}
                captionLayout="dropdown"
                startMonth={startMonth ?? yearsFromNow(-100, "start")}
                endMonth={endMonth ?? yearsFromNow(10, "end")}
                selected={draft.from ? { from: draft.from, to: draft.to } : undefined}
                // The first day pressed starts a new period, the second ends it (in either order).
                onSelect={(_, picked) => {
                  const from = draft.from;
                  if (!from || draft.to) {
                    setDraft({ from: picked });
                    setFromText(formatInput(picked));
                    setToText("");
                    setError(null);
                    return;
                  }
                  commit(picked < from ? { from: picked, to: from } : { from, to: picked }, true);
                }}
              />
            </div>
            {range && !required && (
              <Button variant="ghost" size="sm" className="self-end" onClick={() => commit(null, true)}>
                {l.clear}
              </Button>
            )}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );

  if (!basis) return popover;
  return (
    <div data-slot="date-range-picker" className={cn("flex min-w-0 flex-wrap gap-2xs", className)}>
      <Select aria-label={l.basis} options={basis.options} value={basis.value} onValueChange={(v) => v !== null && basis.onChange(v)} disabled={disabled} className="w-auto max-w-full" />
      {popover}
    </div>
  );
}
