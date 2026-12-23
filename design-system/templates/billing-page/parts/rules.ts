import { calendarDay } from "@/lib/format";
import type { Invoice, PlanOption, UsageMeasure } from "./types";

/** From this share of a limit a measure is near it: the meter turns and the page says how much is left. */
export const WARN_AT = 0.8;

const DAY = 24 * 3_600_000;

/** Where a measure stands against its limit. `full` is exactly at it: nothing more fits, nothing is over yet. */
export type UsageState = "unlimited" | "ok" | "near" | "full" | "over";

export function usageState(measure: UsageMeasure): UsageState {
  const { used, limit } = measure;
  if (limit === undefined) return "unlimited";
  if (used > limit) return "over";
  if (used === limit) return "full";
  return limit > 0 && used / limit >= WARN_AT ? "near" : "ok";
}

/** The invoice a payment failed on, the newest first: what BillingNotice asks to pay. */
export const failedInvoice = (invoices: Invoice[]) => invoices.find((i) => i.status === "failed");

/** Days from the date it is `now` in `timeZone` until `date`, a calendar date; 0 on that day and once it has passed. */
export function daysUntil(date: Date, now: Date, timeZone?: string): number {
  const count = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY;
  return Math.max(0, count(date) - count(calendarDay(now, timeZone)));
}

/** A date some whole days after another. */
export const addDays = (date: Date, days: number) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days, date.getHours(), date.getMinutes());

/** Whether moving from one plan to another costs more (up) or less (down). A plan of the same price counts as up. */
export const direction = (from: { price: number }, to: PlanOption): "up" | "down" => (to.price < from.price ? "down" : "up");
