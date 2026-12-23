/*
 * The shape of a billing page's content (content.ts): the subscription a workspace pays for, what it has used of
 * it, and what it was charged. The parts and the page read these values; only content.ts knows the example
 * domain. A project's own content type-checks against the same shape.
 *
 * Every date here is a calendar date (local midnight: `new Date(2026, 4, 20)`), the same day for every reader.
 * Turn a billing provider's timestamp into one with `calendarDay(moment, timeZone)` from `@/lib/format`.
 */

/** How a plan's price repeats. */
export type BillingPeriod = "month" | "year";

/** A quantity counted in both languages ("1,400 messages", "1,400건"), as `f.count` takes it. */
export interface CountWords {
  en: { one: string; other: string };
  ko: { noun: string; counter: string };
}

/** The plan the workspace is on now, and where it stands. */
export interface CurrentPlan {
  /** A plan option's `id`, when there are options to change to. */
  id: string;
  name: string;
  /** Per `period`, in `currency`, tax as `currency.tax` says. 0 is a free plan. */
  price: number;
  period: BillingPeriod;
  /** The next payment: when, and how much (usage billed past a limit included). Missing on a free plan, in a trial and once canceled. */
  next?: { at: Date; amount: number };
  /** In a trial: when it ends. */
  trialEndsAt?: Date;
  /** Canceled at the end of the period: the day the plan stops. It can still be resumed until then. */
  cancelsAt?: Date;
}

/** A plan the workspace can change to. */
export interface PlanOption {
  id: string;
  name: string;
  price: number;
  period: BillingPeriod;
  /** One line: who it is for. */
  summary: string;
  /** Two to four lines: what it includes, limits first. */
  features: string[];
}

/** One thing measured against the plan: an amount used, its limit, and what happens past it. */
export interface UsageMeasure {
  id: string;
  /** What is counted: "Messages sent". */
  label: string;
  used: number;
  /** Missing when the plan sets no limit: the amount is written without a meter. */
  limit?: number;
  /** The quantity's words: "1,400 messages", "1,400건". */
  unit: CountWords;
  /** When the count starts again. Missing for what does not reset (seats, storage). */
  resetsAt?: Date;
  /** What happens past the limit: the amount over is billed, or more is blocked until there is room. */
  over: "billed" | "blocked";
  /** That, in one sentence, with the price or the effect: "Each message past the limit is billed at ₩9." */
  overNote: string;
}

export type InvoiceStatus = "paid" | "open" | "failed" | "refunded";

/** One invoice: issued on a date for a period, its amount (in `currency`), and whether it was paid. */
export interface Invoice {
  id: string;
  /** The number people quote to support and accounting. */
  number: string;
  issuedAt: Date;
  period: { start: Date; end: Date };
  amount: number;
  status: InvoiceStatus;
}

/**
 * How the plan is paid, as a summary: the page never shows or takes card details. Changing it is the payment
 * provider's own screen (`onUpdatePaymentMethod`).
 */
export type PaymentMethodSummary =
  | { kind: "card"; label: string; brand: string; last4: string; expires: string }
  | { kind: "invoice"; label: string; detail: string };

/** Where tax invoices go: the Korean example's business details. */
export interface TaxDetailsValue {
  businessNumber: string;
  company: string;
  email: string;
}

export interface BillingContent {
  text: {
    /** The page's h1. */
    title: string;
    /** Under the title: whose subscription this is. */
    description?: string;
  };
  plan: CurrentPlan;
  /** The currency every amount is in, and how tax is written beside a price. Never inherited from the example. */
  currency: { code: string; tax: string };
  /** One to four measures; the ones without a limit show no meter. */
  usage: UsageMeasure[];
  /** Newest first. */
  invoices: Invoice[];
  /** Missing for a free plan, or a contract paid another way that has nothing to show. */
  paymentMethod?: PaymentMethodSummary;
  /** The plans to change to, and when a change applies. Without it there is no plan change on this page. */
  plans?: { options: PlanOption[]; upgrade: "now" | "next-period"; downgrade: "now" | "next-period" };
  /** What happens after the product's conditions: an unpaid invoice, a trial, a cancellation. Each `then` finishes a sentence. */
  notices: { pastDue: { graceDays: number; then: string }; trialThen: string; cancelThen: string };
  /** Whether the person looking may change the plan and pay; without it the amounts show and `ask` says whom to ask. */
  can: { manage: boolean; ask: string };
  /** Tax invoice details: the Korean example's part. Empty in English. */
  taxDetails: TaxDetailsValue[];
}

/**
 * The services the page calls. Each rejects when it could not be reached (or, for a payment, did not go
 * through); the page says so and nothing changes. `onUpdatePaymentMethod` leads to the payment provider's own
 * screen: the page never takes card details.
 */
export interface BillingServices {
  retryPayment?: (invoiceId: string) => Promise<void>;
  changePlan?: (planId: string) => Promise<void>;
  resumePlan?: () => Promise<void>;
  onUpdatePaymentMethod?: () => void;
}
