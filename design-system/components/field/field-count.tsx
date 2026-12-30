import * as React from "react";
import { cn } from "@/lib/utils";

export type FieldCountMode = "character" | "word" | ((text: string) => number);
export function countText(text: string, mode: FieldCountMode = "character", locale?: string) {
  if (typeof mode === "function") return mode(text);
  if (typeof Intl.Segmenter !== "function") return mode === "word"
    ? (text.match(/\S+/g)?.length ?? 0) : Array.from(text).length;
  const segments = new Intl.Segmenter(locale, { granularity: mode === "word" ? "word" : "grapheme" });
  let count = 0;
  for (const segment of segments.segment(text)) if (mode !== "word" || segment.isWordLike) count++;
  return count;
}

export interface FieldCountProps extends Omit<React.ComponentProps<"span">, "children"> {
  value: string;
  limit?: number;
  mode?: FieldCountMode;
  locale?: string;
  format?: (count: number, limit?: number) => React.ReactNode;
}

/** Counts only. Never rewrite an in-progress composition or change form validity. */
export function FieldCount({ value, mode, locale, limit, format, className, ...props }: FieldCountProps) {
  const count = React.useMemo(() => countText(value, mode, locale), [value, mode, locale]);
  return <span {...props} data-slot="field-count" data-over={limit != null && count > limit || undefined}
    className={cn("text-label-sm tabular-nums text-fg-subtle data-over:text-warning-fg", className)}>
    {format ? format(count, limit) : limit == null ? count : count + " / " + limit}
  </span>;
}
