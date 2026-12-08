import * as React from "react";
import { DayPicker } from "react-day-picker";
import { cn } from "@/lib/utils";

/** Pass `locale` (from `react-day-picker/locale`) for month and day names in another language, `labels` for the screen-reader text. */
export type CalendarProps = React.ComponentProps<typeof DayPicker>;

const day = "flex size-(--spacing-control-md) items-center justify-center not-[.rdp-range_middle]:rounded-md text-body-sm";
const monthButton =
  "flex size-(--spacing-control-sm) items-center justify-center rounded-md text-fg-subtle outline-hidden hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

export function Calendar({ className, classNames, ...props }: CalendarProps) {
  return (
    <DayPicker
      showOutsideDays
      className={cn("w-fit text-fg", className)}
      classNames={{
        months: "relative flex flex-col gap-md",
        month: "flex flex-col gap-sm",
        month_caption: "flex h-control-sm items-center justify-center text-body-sm font-semibold",
        nav: "absolute inset-x-0 top-0 flex items-center justify-between",
        button_previous: monthButton,
        button_next: monthButton,
        weekdays: "flex",
        weekday: "flex size-(--spacing-control-md) items-center justify-center text-label-sm text-fg-subtle",
        week: "flex",
        day: day,
        day_button: "flex size-full items-center justify-center rounded-md outline-hidden hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-focus",
        // react-day-picker puts every modifier's classes on one cell (a selected day in a range is also
        // range_middle, and may be today), so each colour is scoped to the cells no other colour targets.
        selected: "not-[.rdp-range_middle]:bg-primary not-[.rdp-range_middle]:text-on-primary not-[.rdp-range_middle]:hover:bg-primary-hover [&>button]:hover:bg-transparent",
        range_middle: "rdp-range_middle bg-primary-subtle text-primary-fg",
        today: "font-semibold not-data-selected:not-data-outside:text-primary",
        outside: "not-data-selected:text-fg-subtle",
        disabled: "text-fg-disabled opacity-50",
        ...classNames,
      }}
      {...props}
    />
  );
}
