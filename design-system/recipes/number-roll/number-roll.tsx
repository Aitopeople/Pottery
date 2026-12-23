import * as React from "react";
import { motion } from "motion/react";
import { useLocale } from "@/components/ui/pottery-provider";
import { PotteryMotionConfig } from "@/components/ui/recipes/motion-config";
import { formatCompact, formatLocale, formatMoney, formatNumber, numberGroups, type FormatLocale } from "@/lib/format";
import { useSpring, type SpringTransition } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * Each digit is a window one line tall (`1lh`) over a column of 0–9; the column moves by tenths of its height.
 * Other characters (separators, 만, 억, ₩, K, %) sit still.
 */
const CSS = `[data-slot="number-roll-digit"] { display: inline-block; height: 1lh; overflow: clip; }
[data-slot="number-roll-column"] { display: flex; flex-direction: column; }`;

const DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];
const IS_DIGIT = /^[0-9]$/;

export type NumberRollFormat = "number" | "compact" | "money" | ((value: number, locale: FormatLocale) => string);

/**
 * The value as text, the way `@/lib/format` writes it: grouped digits ("1,234,567"), compact ("1,235만",
 * "1.2M"), money ("1,234,567원", "₩1,234,567"), or your own function.
 */
export function formatRollValue(value: number, format: NumberRollFormat = "number", locale?: FormatLocale, currency?: string): string {
  const l = formatLocale(locale);
  if (typeof format === "function") return format(value, l);
  if (format === "compact") return formatCompact(value, l);
  if (format === "money") return formatMoney(value, { currency, locale: l });
  return formatNumber(value, l);
}

export interface NumberRollProps extends Omit<React.HTMLAttributes<HTMLSpanElement>, "children"> {
  /** The number. A change rolls the digits that changed; the first render does not move. */
  value: number;
  /** How to write it: `number` (default), `compact` (만/억 in Korean), `money`, or a function. */
  format?: NumberRollFormat;
  /** `en` or `ko`; the PotteryProvider's or the page's when not given. */
  locale?: FormatLocale;
  /** The currency for `format="money"`. Default `KRW`. */
  currency?: string;
  /** Announce changes to screen readers (`polite`). Default `off`: a number that changes often is noise. */
  live?: "off" | "polite";
}

function Digit({ digit, transition }: { digit: number; transition: SpringTransition }) {
  return (
    <span data-slot="number-roll-digit">
      <motion.span data-slot="number-roll-column" initial={false} animate={{ y: `${-digit * 10}%` }} transition={transition}>
        {DIGITS.map((d) => (
          <span key={d}>{d}</span>
        ))}
      </motion.span>
    </span>
  );
}

/**
 * A number whose digits roll to the new value when it changes: a KPI that updates, a price as a plan is
 * picked, a counter. The first render is still; only digits that changed move.
 * Screen readers get the value as one sr-only string; the rolling digits are `aria-hidden`. Digits are
 * tabular, so the width does not jitter. Under reduced motion the new value is there at once.
 */
export function NumberRoll({ value, format = "number", locale, currency, live = "off", className, ...props }: NumberRollProps) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const transition = useSpring("gentle", ref);
  const text = formatRollValue(value, format, useLocale(locale), currency);
  const groups = numberGroups(text);
  return (
    <PotteryMotionConfig scope={ref}>
      <span ref={ref} data-slot="number-roll" className={cn("inline-flex min-w-0 max-w-full tabular-nums", className)} {...props}>
        {/* React 19 hoists this into <head> once, however many numbers the page renders. */}
        <style href="pottery-number-roll" precedence="default">
          {CSS}
        </style>
        <span className="sr-only" aria-live={live === "polite" ? "polite" : undefined}>
          {text}
        </span>
        <span aria-hidden="true" className="flex min-w-0 flex-wrap">
          {groups.map((group, index) => {
            const chars = Array.from(group);
            // Group from the right too, so 999 → 1,000 retains the ones column.
            return (
              <span key={groups.length - index} className="flex min-w-0 max-w-full flex-wrap">
                {chars.map((c, i) => {
                  const key = chars.length - i;
                  return IS_DIGIT.test(c) ? <Digit key={`d${key}`} digit={Number(c)} transition={transition} /> : <span key={`c${key}`}>{c}</span>;
                })}
              </span>
            );
          })}
        </span>
      </span>
    </PotteryMotionConfig>
  );
}
