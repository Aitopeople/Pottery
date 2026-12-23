import * as React from "react";
import { DayButton as DayPickerDayButton, DayPicker, type DayButtonProps } from "react-day-picker";
import { ko } from "react-day-picker/locale/ko";
import { useLocale, useTimeZone } from "@/components/ui/pottery-provider";
import { calendarDay } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * A day's name starts with the number shown on it, then the full date and state from the locale:
 * "7, Monday, December 7th, 2026". Speech input users say what they see (WCAG 2.5.3), and no date
 * format contains the bare number as a word: English writes "7th", Korean "7일".
 */
function DayButton({ children, "aria-label": label, ...props }: DayButtonProps) {
  const shown = typeof children === "string" || typeof children === "number" ? String(children) : undefined;
  return (
    <DayPickerDayButton aria-label={label && shown ? `${shown}, ${label}` : label} {...props}>
      {children}
    </DayPickerDayButton>
  );
}

/** Follows the PotteryProvider's or the page's language. Pass `locale` (from `react-day-picker/locale`) for another one, `labels` for the screen-reader text. */
export type CalendarProps = React.ComponentProps<typeof DayPicker>;

const day = "flex min-h-(--calendar-cell-size) pointer-coarse:min-h-touch min-w-0 items-center justify-center not-[.rdp-range-middle]:rounded-md text-body-sm";
const monthButton =
  "pointer-events-auto flex size-(--spacing-control-sm) pointer-coarse:min-h-touch pointer-coarse:min-w-touch items-center justify-center rounded-md text-fg-subtle hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

export function Calendar({ className, classNames, components, locale, today, ...props }: CalendarProps) {
  const language = useLocale();
  const timeZone = useTimeZone();
  return (
    <DayPicker
      data-slot="calendar"
      showOutsideDays
      locale={locale ?? (language === "ko" ? ko : undefined)}
      // "Today" where the product is, not where the browser is. DayPicker works it out itself when it has a zone.
      today={today ?? (props.timeZone ? undefined : calendarDay(new Date(), timeZone))}
      components={{ DayButton, ...components }}
      className={cn("w-[calc(7*var(--calendar-cell-size))] max-w-full min-w-0 text-fg", className)}
      classNames={{
        months: "relative flex flex-col gap-md",
        month: "flex flex-col gap-sm",
        month_caption: "flex min-h-control-sm pointer-coarse:min-h-touch items-center justify-center px-control-sm pointer-coarse:px-touch text-center wrap-anywhere text-body-sm font-semibold",
        caption_label: "flex min-w-0 items-center gap-3xs",
        // captionLayout="dropdown": a native select per month and year, invisible over its label, so the
        // label carries the look and the select the keyboard and screen reader.
        dropdowns: "flex min-w-0 flex-wrap items-center justify-center gap-3xs",
        dropdown_root: "relative inline-flex min-h-control-sm max-w-full items-center rounded-md px-xs hover:bg-surface-muted has-focus-visible:outline-2 has-focus-visible:outline-focus",
        dropdown: "absolute inset-0 w-full cursor-pointer appearance-none opacity-0",
        chevron: "fill-current",
        nav: "pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between",
        button_previous: monthButton,
        button_next: monthButton,
        month_grid: "block w-full [&>thead]:block",
        weeks: "grid gap-(--calendar-row-gap)",
        weekdays: "grid grid-flow-col auto-cols-fr",
        weekday: "flex min-h-(--calendar-cell-size) min-w-0 items-center justify-center text-label-sm text-fg-subtle",
        week: "grid grid-flow-col auto-cols-fr",
        day: day,
        day_button: "flex min-h-(--calendar-cell-size) pointer-coarse:min-h-touch w-full self-stretch items-center justify-center rounded-md hover:bg-surface-muted focus-visible:relative focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
        // react-day-picker puts every modifier's classes on one cell (a selected day in a range is also
        // range_middle, and may be today), so each colour is scoped to the cells no other colour targets.
        // The marker class has no underscore: Tailwind reads `_` in an arbitrary variant as a space.
        selected: "[&>button]:underline [&>button]:underline-offset-2 not-[.rdp-range-middle]:bg-primary not-[.rdp-range-middle]:text-on-primary not-[.rdp-range-middle]:hover:bg-primary-hover [&>button]:hover:bg-transparent",
        range_middle: "rdp-range-middle bg-primary-subtle text-primary-fg",
        today: "font-semibold not-data-selected:not-data-outside:text-primary-fg",
        outside: "not-data-selected:text-fg-subtle",
        disabled: "text-fg-disabled opacity-50",
        ...classNames,
      }}
      {...props}
    />
  );
}
