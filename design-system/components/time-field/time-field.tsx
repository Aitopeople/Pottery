import { Clock } from "lucide-react";
import { PotteryIcon } from "@/lib/pottery-icons";
import * as React from "react";
import { Field as BaseField } from "@base-ui/react/field";
import { Button } from "@/components/ui/button";
import { FormValue, useFormReset } from "@/components/ui/form-value";
import { Field, FieldLabel } from "@/components/ui/field";
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select } from "@/components/ui/select";
import { useLabels, useLocale } from "@/components/ui/pottery-provider";
import type { FormatLocale } from "@/lib/format";
import { cn } from "@/lib/utils";

export interface TimeFieldLabels {
  hour: string;
  minute: string;
  /** Name of the AM/PM part, with a 12-hour clock. */
  period: string;
  am: string;
  pm: string;
  /** Read for a part with nothing in it yet. */
  empty: string;
  /** Name of the clock button and of the popup it opens. */
  choose: string;
  done: string;
}

const text: Record<FormatLocale, TimeFieldLabels> = {
  en: { hour: "Hour", minute: "Minute", period: "AM/PM", am: "AM", pm: "PM", empty: "Empty", choose: "Choose time", done: "Done" },
  ko: { hour: "시", minute: "분", period: "오전/오후", am: "오전", pm: "오후", empty: "비어 있음", choose: "시간 선택", done: "완료" },
};

export interface TimeFieldProps {
  /** The time as `"HH:mm"` on a 24-hour clock ("09:05", "21:30"), or `null` for none, when controlled. */
  value?: string | null;
  /** The time on first render, when uncontrolled. */
  defaultValue?: string | null;
  /** Called with `"HH:mm"` once every part is filled, and with `null` when a part is cleared. */
  onChange?: (value: string | null) => void;
  /** 12 (with AM/PM) or 24. From the language by default: the clock English and Korean readers see in `Intl`. */
  hourCycle?: 12 | 24;
  /** Minutes move by this step with the arrow keys, and a typed minute is rounded down to it. 1 by default. */
  minuteStep?: number;
  /** For typed minutes. Custom results must be whole minutes in 0..59. */
  minuteRounding?: "floor" | "preserve" | ((minutes: number, step: number) => number);
  /** Language of the text, the default hour cycle and where AM/PM goes (before the hour in Korean). The PotteryProvider's or the page's by default. */
  locale?: FormatLocale;
  /** Submits the time as `"HH:mm"` under this name in a form. */
  name?: string;
  /** Block submitting until every part is filled. */
  required?: boolean;
  disabled?: boolean;
  /** Marks the value as wrong: a danger border and `aria-invalid` on each part. */
  invalid?: boolean;
  autoFocus?: boolean;
  /** Built-in text, in the current language. Pass only the entries to change. */
  labels?: Partial<TimeFieldLabels>;
  className?: string;
  "aria-label"?: string;
  id?: string;
  "aria-describedby"?: string;
}

type Part = "hour" | "minute" | "period";
interface Parts {
  hour: number | null; // 0–23 on a 24-hour clock, 1–12 on a 12-hour one
  minute: number | null;
  period: "am" | "pm" | null;
}

const pad = (n: number) => String(n).padStart(2, "0");

function toParts(value: string | null | undefined, cycle: 12 | 24): Parts {
  const m = value ? /^(\d{1,2}):(\d{2})$/.exec(value) : null;
  if (!m) return { hour: null, minute: null, period: null };
  const h = Math.min(23, Number(m[1]));
  const minute = Math.min(59, Number(m[2]));
  if (cycle === 24) return { hour: h, minute, period: null };
  return { hour: h % 12 === 0 ? 12 : h % 12, minute, period: h < 12 ? "am" : "pm" };
}

function toValue(p: Parts, cycle: 12 | 24): string | null {
  if (p.hour === null || p.minute === null) return null;
  if (cycle === 24) return [pad(p.hour), pad(p.minute)].join(":");
  if (p.period === null) return null;
  return [pad((p.hour % 12) + (p.period === "pm" ? 12 : 0)), pad(p.minute)].join(":");
}

const localeTag = (l: FormatLocale) => (l === "ko" ? "ko-KR" : "en-US");

/** The clock and the order of its parts that `Intl` uses for the language: both English and Korean read 12-hour times, Korean with 오전/오후 first. */
function clockOf(l: FormatLocale): { cycle: 12 | 24; periodFirst: boolean } {
  const format = new Intl.DateTimeFormat(localeTag(l), { hour: "numeric", minute: "2-digit" });
  const cycle = format.resolvedOptions().hourCycle;
  const parts = format.formatToParts(new Date(2026, 0, 1, 21, 5)).map((p) => p.type);
  return { cycle: cycle === "h23" || cycle === "h24" ? 24 : 12, periodFirst: parts.indexOf("dayPeriod") > -1 && parts.indexOf("dayPeriod") < parts.indexOf("hour") };
}

/** What a Field gives the control inside it: the ids of its label and descriptions. */
type FieldIds = Pick<React.ComponentProps<"input">, "aria-labelledby" | "aria-describedby">;

export function TimeField(props: TimeFieldProps) {
  // Field.Control is Base UI's public way to read these ids. Disabled, it registers nothing with the form: FormValue does that.
  return <BaseField.Control disabled render={(ids) => <TimeFieldControl {...props} ids={ids} />} />;
}

function TimeFieldControl({
  ids,
  value,
  defaultValue = null,
  onChange,
  hourCycle,
  minuteStep = 1,
  locale,
  name,
  required,
  disabled,
  invalid,
  autoFocus,
  labels,
  className,
  ...props
}: TimeFieldProps & { ids: FieldIds }) {
  const language = useLocale(locale);
  const l = useLabels(text, labels, language);
  const clock = clockOf(language);
  const cycle = hourCycle ?? clock.cycle;
  const step = Number.isFinite(minuteStep) ? Math.max(1, Math.min(30, Math.floor(minuteStep))) : 1;

  const [parts, setParts] = React.useState<Parts>(() => toParts(value === undefined ? defaultValue : value, cycle));
  const emitted = React.useRef<string | null>(toValue(parts, cycle));
  // A controlled value replaces the parts when it changes from outside; a half-typed time stays while
  // the value is still null.
  React.useEffect(() => {
    if (value === undefined || value === emitted.current) return;
    emitted.current = value;
    setParts(toParts(value, cycle));
  }, [value, cycle]);

  // A clock that changes (hourCycle, or the language) keeps the time, written the new clock's way.
  const [shownCycle, setShownCycle] = React.useState(cycle);
  if (shownCycle !== cycle) {
    setShownCycle(cycle);
    setParts(toParts(toValue(parts, shownCycle), cycle));
  }

  /** Digits typed into the focused part so far ("1" while waiting to see if "12" follows). */
  const typed = React.useRef<{ part: Part; digits: string } | null>(null);
  const refs = { hour: React.useRef<HTMLSpanElement>(null), minute: React.useRef<HTMLSpanElement>(null), period: React.useRef<HTMLSpanElement>(null) };
  const order: Part[] = cycle === 24 ? ["hour", "minute"] : clock.periodFirst ? ["period", "hour", "minute"] : ["hour", "minute", "period"];

  const update = (next: Parts) => {
    setParts(next);
    const v = toValue(next, cycle);
    if (v !== emitted.current) {
      emitted.current = v;
      onChange?.(v);
    }
  };
  const move = (from: Part, by: 1 | -1) => {
    const target = order[order.indexOf(from) + by];
    if (target) refs[target].current?.focus();
  };

  const range = { hour: cycle === 24 ? [0, 23] : [1, 12], minute: [0, Math.floor(59 / step) * step] } as const;
  const spin = (part: "hour" | "minute", by: number) => {
    const [min, max] = range[part];
    const unit = part === "minute" ? step : 1;
    const current = parts[part];
    let next: number;
    if (current === null) next = by > 0 ? min : max;
    else {
      const snapped = part === "minute" ? Math.floor(current / step) * step : current;
      const span = max - min + unit;
      next = ((((snapped - min + by * unit) % span) + span) % span) + min;
    }
    update({ ...parts, [part]: next });
  };

  const typeDigit = (part: "hour" | "minute", digit: number) => {
    const before = typed.current?.part === part ? typed.current.digits : "";
    const digits = before + String(digit);
    const n = Number(digits);
    const [min, max] = part === "hour" ? range.hour : [0, 59];
    // A first digit that no second digit could follow is the whole number: 3 for an hour on a 12-hour clock, 7 for a minute.
    const done = digits.length === 2 || n * 10 > max;
    if (digits.length === 2 && n > max) {
      // "13" on a 12-hour clock: start again from the new digit.
      typed.current = null;
      return typeDigit(part, digit);
    }
    const finish = (v: number) => {
      if (part !== "minute" || props.minuteRounding === "preserve") return v;
      const result = typeof props.minuteRounding === "function" ? props.minuteRounding(v, step) : Math.floor(v / step) * step;
      return Number.isInteger(result) && result >= 0 && result <= 59 ? result : v;
    };
    if (done) {
      typed.current = null;
      if (n < min) return update({ ...parts, [part]: null });
      update({ ...parts, [part]: finish(n) });
      move(part, 1);
      return;
    }
    typed.current = { part, digits };
    update({ ...parts, [part]: n >= min ? finish(n) : null });
  };

  const onKeyDown = (part: Part) => (event: React.KeyboardEvent<HTMLSpanElement>) => {
    if (disabled || event.altKey || event.ctrlKey || event.metaKey) return;
    const key = event.key;
    const handled = () => event.preventDefault();
    if (key === "ArrowLeft" || key === "ArrowRight") {
      handled();
      typed.current = null;
      move(part, key === "ArrowLeft" ? -1 : 1);
    } else if (key === "Backspace" || key === "Delete") {
      handled();
      typed.current = null;
      if (parts[part] === null) {
        if (key === "Backspace") move(part, -1);
      } else update({ ...parts, [part]: null });
    } else if (part === "period") {
      const toAm = key === "a" || key === "A" || event.code === "KeyA";
      const toPm = key === "p" || key === "P" || event.code === "KeyP";
      if (key === "ArrowUp" || key === "ArrowDown") {
        handled();
        update({ ...parts, period: parts.period === "am" ? "pm" : "am" });
      } else if (toAm || toPm) {
        handled();
        update({ ...parts, period: toAm ? "am" : "pm" });
        move(part, 1);
      }
    } else if (key === "ArrowUp" || key === "ArrowDown") {
      handled();
      typed.current = null;
      spin(part, key === "ArrowUp" ? 1 : -1);
    } else if (key === "Home" || key === "End") {
      handled();
      typed.current = null;
      update({ ...parts, [part]: range[part][key === "Home" ? 0 : 1] });
    } else if (/^[0-9]$/.test(key)) {
      handled();
      typeDigit(part, Number(key));
    }
  };

  // React's autoFocus only reaches form controls; the parts are spans.
  React.useEffect(() => {
    if (autoFocus && !disabled) refs[order[0]].current?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- autoFocus acts once, on mount
  }, []);

  const labelId = ids["aria-labelledby"];
  const root = React.useRef<HTMLDivElement>(null);
  const focusFirstEmpty = () => refs[order.find((p) => parts[p] === null) ?? order[0]].current?.focus();
  // A label only focuses form controls by itself; the parts are spans.
  const onLabel = React.useRef(focusFirstEmpty);
  React.useEffect(() => {
    onLabel.current = focusFirstEmpty;
  });
  React.useEffect(() => {
    const label = labelId ? root.current?.ownerDocument.getElementById(labelId) : null;
    const listener = () => onLabel.current();
    label?.addEventListener("click", listener);
    return () => label?.removeEventListener("click", listener);
  }, [labelId]);
  useFormReset(root, () => {
    if (value !== undefined) return;
    typed.current = null;
    emitted.current = defaultValue;
    setParts(toParts(defaultValue, cycle));
  });
  const ariaLabel = props["aria-label"];
  const value24 = toValue(parts, cycle);

  // A touch keyboard cannot edit a span. The clock offers the same parts and steps
  // without requiring a keyboard, including when the field starts empty.
  const picker = (part: Part) => {
    const unit = part === "minute" ? step : 1;
    const [min, max] = part === "period" ? [0, 1] : range[part];
    const options = part === "period"
      ? [{ value: "am", label: l.am }, { value: "pm", label: l.pm }]
      : Array.from({ length: (max - min) / unit + 1 }, (_, i) => {
          const n = min + i * unit;
          return { value: String(n), label: part === "hour" && cycle === 12 ? String(n) : pad(n) };
        });
    return (
      <Field key={part} className="flex min-w-0 flex-col gap-3xs">
        <FieldLabel>{l[part]}</FieldLabel>
        <Select
          aria-label={l[part]}
          placeholder={l.empty}
          options={[{ value: "", label: l.empty }, ...options]}
          value={String(parts[part] ?? "")}
          onValueChange={(next) => update({ ...parts, [part]: !next ? null : part === "period" ? next : Number(next) })}
        />
      </Field>
    );
  };

  const segment = (part: Part) => {
    const v = parts[part];
    const isPeriod = part === "period";
    const shown = v === null ? "––" : isPeriod ? (v === "am" ? l.am : l.pm) : part === "hour" && cycle === 12 ? String(v) : pad(v as number);
    const [min, max] = isPeriod ? [0, 1] : range[part];
    return (
      <span
        key={part}
        ref={refs[part]}
        role="spinbutton"
        tabIndex={disabled ? -1 : 0}
        aria-label={l[part]}
        aria-valuemin={min}
        aria-valuemax={part === "minute" && props.minuteRounding && props.minuteRounding !== "floor" ? 59 : max}
        aria-valuenow={v === null ? undefined : isPeriod ? (v === "am" ? 0 : 1) : (v as number)}
        aria-valuetext={v === null ? l.empty : shown}
        aria-disabled={disabled || undefined}
        aria-required={required || undefined}
        aria-invalid={invalid || undefined}
        data-placeholder={v === null ? "" : undefined}
        onKeyDown={onKeyDown(part)}
        onBlur={() => (typed.current = null)}
        className="inline-flex h-[1.5rem] min-w-[1.5rem] items-center justify-center rounded-sm px-3xs tabular-nums outline-hidden select-none focus:bg-primary-subtle focus:text-primary-fg data-placeholder:text-fg-subtle"
      >
        {shown}
      </span>
    );
  };

  return (
    <div
      ref={root}
      role="group"
      data-slot="time-field"
      id={props.id}
      aria-label={ariaLabel}
      aria-labelledby={!ariaLabel && labelId ? labelId : undefined}
      aria-describedby={[ids["aria-describedby"], props["aria-describedby"]].filter(Boolean).join(" ") || undefined}
      data-disabled={disabled ? "" : undefined}
      data-invalid={invalid ? "" : undefined}
      // Pressing the box, outside a part, focuses the first empty part (or the first part).
      onPointerDown={(event) => {
        if (disabled || !event.currentTarget.contains(event.target as Node) || (event.target as Element).closest("[role=spinbutton], button")) return;
        event.preventDefault();
        focusFirstEmpty();
      }}
      className={cn(
        "flex min-h-control-md w-full min-w-0 flex-wrap cursor-text items-center gap-3xs rounded-md border border-line-strong bg-surface ps-sm pe-3xs text-body-sm text-fg transition-colors focus-within:outline-2 focus-within:outline-offset-[-1px] focus-within:outline-focus data-disabled:cursor-not-allowed data-disabled:bg-surface-muted data-disabled:text-fg-disabled data-invalid:border-danger-fg in-data-invalid:border-danger-fg",
        className,
      )}
    >
      {order.map((part, i) => (
        <React.Fragment key={part}>
          {segment(part)}
          {part === "hour" && order[i + 1] === "minute" && (
            <span aria-hidden className="text-fg-subtle">
              :
            </span>
          )}
        </React.Fragment>
      ))}
      <Popover>
        <PopoverTrigger disabled={disabled} render={<Button iconOnly size="sm" variant="ghost" className="ms-auto" aria-label={l.choose} />}>
          <PotteryIcon name="clock" glyph={Clock} />
        </PopoverTrigger>
        {!disabled && (
          <PopoverContent fit align="end" aria-label={l.choose} className="flex flex-col gap-sm">
            {order.map(picker)}
            <PopoverClose render={<Button size="sm" />}>{l.done}</PopoverClose>
          </PopoverContent>
        )}
      </Popover>
      <FormValue name={name} required={required} disabled={disabled} value={value24 ?? ""} onFocus={focusFirstEmpty} />
    </div>
  );
}
