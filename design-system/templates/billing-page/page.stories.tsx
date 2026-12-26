import { useRef, type ComponentType } from "react";
import { ToastProvider } from "@/components/ui/toast";
import { createFormat } from "@/lib/format";
import { contentIn, sampleNow, samplesIn } from "./content";
import { BillingPage } from "./page";
import { addDays, direction, WARN_AT } from "./parts/rules";
import type { BillingContent, BillingServices, UsageMeasure } from "./parts/types";
import {
  changeFailedTitle,
  changePlanLabel,
  chooseLabel,
  downloadLabel,
  overTitle,
  paymentFailedTitle,
  paymentRecoveredToast,
  retryFailedTitle,
  retryingLabel,
  retryLabel,
  scheduledToast,
  sectionTitles,
  switchedToast,
  switchLabel,
} from "./parts/words";

const f = createFormat();
const content = contentIn(f);
const samples = samplesIn(f);

/** The app's ToastProvider, which the notices that a change is done need. A product wraps the app in it once. */
const withToasts = (Story: ComponentType) => (
  <ToastProvider>
    <Story />
  </ToastProvider>
);

/*
 * Stand-in services: one that answers, one that never answers and one that fails. A story passes the one it
 * needs; none of them fakes a result the page did not ask for. The payment provider's screen is the product's,
 * so changing the payment method here does nothing.
 */
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const ok = async () => {
  await wait(200);
};
const never = () => new Promise<never>(() => {});
const fails = async () => {
  await wait(200);
  throw new Error("declined");
};
const services: Required<BillingServices> = { retryPayment: ok, changePlan: ok, resumePlan: ok, onUpdatePaymentMethod: () => {} };

export default {
  title: "Templates/Billing page",
  component: BillingPage,
  decorators: [withToasts],
  args: { content, ...services, now: sampleNow, onDownloadInvoice: () => {}, onEditTaxDetails: () => {} },
};

// Variants and flows are made from content (its plan, its measures, its invoices) and the page's own words
// (parts/words.ts), so they still find their targets when content.ts is rewritten for another product.
const exactly = (text: string) => new RegExp(`^${text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`);
const with_ = (patch: Partial<BillingContent>): BillingContent => ({ ...content, ...patch });

/** The first measure with a limit that starts again: the one a period's use pushes near and past it. */
const counted = content.usage.find((m) => m.limit !== undefined && m.resetsAt) ?? content.usage.find((m) => m.limit !== undefined)!;
const usageWith = (used: (limit: number) => number): UsageMeasure[] => content.usage.map((m) => (m === counted ? { ...m, used: used(m.limit!) } : m));

/** The newest invoice, failed. */
const failedInvoices = content.invoices.map((inv, i) => (i === 0 ? { ...inv, status: "failed" as const } : inv));
const failed = failedInvoices[0];
const failedContent = with_({ invoices: failedInvoices });
const payFlow = [{ click: { role: "button", name: retryLabel(f) } }];

/** The plan one step up from the current one, and the confirm it asks for. */
const options = content.plans?.options ?? [];
const up = options.find((o) => o.id !== content.plan.id && direction(content.plan, o) === "up") ?? options.find((o) => o.id !== content.plan.id)!;
const upWhen = direction(content.plan, up) === "up" ? content.plans?.upgrade : content.plans?.downgrade;
const toChange = [
  { click: { role: "button", name: changePlanLabel(f) } },
  { click: { role: "button", name: exactly(chooseLabel(f, up.name)) } },
  { click: { role: "button", name: exactly(switchLabel(f, up.name)) } },
];

/** A paid plan, ordinary use, the card, and invoices all paid. */
export const Default = { tags: ["reflow"] };

/** The free plan: in place of the payment method and an empty table, what changes on a paid plan. */
export const FreePlan = { args: { content: with_({ plan: samples.free.plan, usage: samples.free.usage, paymentMethod: undefined, invoices: [] }) } };

/** In a trial: how many days are left, what happens after, and no invoice yet. */
export const Trial = {
  args: { content: with_({ plan: { ...content.plan, next: undefined, trialEndsAt: addDays(sampleNow, 5) }, paymentMethod: undefined, invoices: [] }) },
};

/** A measure past 80% of its limit: the meter says so, and how much is left until when (flow). */
export const NearLimit = {
  args: { content: with_({ usage: usageWith((limit) => Math.ceil(limit * Math.max(WARN_AT, 0.86))) }) },
  flow: () => [{ waitFor: { role: "meter", name: counted.label } }],
};

/** A measure past its limit: a notice and the meter say what happens now (billed per unit, or blocked). */
export const OverLimit = {
  args: { content: with_({ usage: usageWith((limit) => limit + Math.ceil(limit * 0.045)) }) },
  flow: () => [{ waitFor: { role: "alert", name: overTitle(f, counted.label) } }],
};

/** A measure with no limit on this plan: its amount in words, no meter. */
export const Unlimited = { args: { content: with_({ plan: samples.unlimited.plan, usage: samples.unlimited.usage }) } };

/** The last payment failed: what happens and by when, the failed row, Retry payment and Change payment method (flow). */
export const PaymentFailed = {
  args: { content: failedContent },
  flow: () => [{ waitFor: { role: "alert", name: paymentFailedTitle(f, f.money(failed.amount, content.currency.code)) } }],
};

/** Paying again takes a while: the button says so (flow). */
export const PaymentRetrying = {
  args: { content: failedContent, retryPayment: never },
  flow: () => [...payFlow, { waitFor: { role: "button", name: retryingLabel(f) } }],
};

/** Paying again failed again: the notice says nothing was charged and what to do (flow). */
export const PaymentRetryFailed = {
  args: { content: failedContent, retryPayment: fails },
  flow: () => [...payFlow, { waitFor: { role: "alert", name: retryFailedTitle(f) } }],
};

/** Paid: the notice goes, the row says Paid, and a toast says how much (flow). */
export const PaymentRecovered = {
  args: { content: failedContent },
  flow: () => [...payFlow, { waitFor: { role: "dialog", name: paymentRecoveredToast(f, f.money(failed.amount, content.currency.code)) } }],
};

/** Canceled at the end of the period: until when it can be used, what happens after, and the way to keep it. */
export const Canceling = {
  args: { content: with_({ plan: { ...content.plan, next: undefined, cancelsAt: content.plan.next?.at ?? addDays(sampleNow, 27) } }) },
};

/** The first period: no invoice yet, and when the first is issued. */
export const NoInvoices = { args: { content: with_({ invoices: [] }) } };

/** Two years of invoices: pagination. */
export const ManyInvoices = { args: { content: with_({ invoices: samples.manyInvoices }) } };

const invoice = content.invoices[0];
const download = () => ({ click: { role: "button", name: downloadLabel(f, invoice.number) } });
export const DownloadPending = invoice ? {
  args: { onDownloadInvoice: never },
  flow: () => [download()],
} : {};
export const DownloadFailed = invoice ? {
  tags: ["reflow"],
  render: function RetryDownload() {
    const tried = useRef(false);
    return <BillingPage {...services} content={content} now={sampleNow} onDownloadInvoice={async () => {
      if (tried.current) return;
      tried.current = true;
      throw new Error("Offline");
    }} />;
  },
  flow: () => [download(), { waitFor: { role: "alert", name: "" } }],
} : {};
export const DownloadRetried = DownloadFailed.flow ? {
  ...DownloadFailed, flow: () => [...DownloadFailed.flow!(), download()],
} : {};

/** Only the invoices on their way: the plan and usage already show. */
export const InvoicesLoading = { args: { invoicesStatus: "loading" } };

/** Only the invoices failed: what happened and Try again in their card; the rest shows. */
export const InvoicesError = { args: { invoicesStatus: "error" } };

/** The first load: each section's title over Skeleton in its shape. */
export const Loading = { args: { status: "loading" } };

/** Nothing could be loaded: what happened, and Try again. */
export const LoadError = { args: { status: "error" } };

/** Seen by someone who may not pay or change the plan: the amounts, no buttons, and whom to ask. */
export const ReadOnly = { args: { content: with_({ can: { ...content.can, manage: false }, invoices: failedInvoices }) } };

/** A contract's long plan name and a ten-digit amount. */
export const LongText = { args: { content: with_({ plan: samples.longest.plan, invoices: samples.longest.invoices }) } };

/** Changing the plan: the plans, a confirm that says what changes and when, then a toast (flow). */
export const ChangePlan = {
  keyboardFlow: () => {
    const choice = { role: "button", name: exactly(chooseLabel(f, up.name)) };
    const choices = options.filter(option => option.id !== content.plan.id);
    return [
      { press: "Tab" }, { expectFocus: { role: "button", name: f.text({ en: "Jump to invoices", ko: "청구서 바로가기" }) } },
      { press: "Tab" }, { expectFocus: { role: "button", name: changePlanLabel(f) } }, { press: "Enter" },
      { expectFocus: { role: "heading", name: sectionTitles(f).plans } },
      ...Array.from({ length: choices.indexOf(up) + 2 }, () => ({ press: "Tab" })),
      { expectFocus: choice }, { press: "Enter" },
      { expectFocus: { role: "button", name: f.text({ en: "Go back", ko: "돌아가기" }) } },
      { press: "Escape" }, { expectFocus: choice },
    ];
  },
  flow: () => [
    ...toChange,
    {
      waitFor: {
        role: "dialog",
        name: upWhen === "next-period" && content.plan.next ? scheduledToast(f, up.name, content.plan.next.at) : switchedToast(f, up.name),
      },
    },
  ],
};

/** The change could not be made: the dialog says the plan stays, and the same button tries again (flow). */
export const ChangePlanFailed = {
  args: { changePlan: fails },
  flow: () => [...toChange, { waitFor: { role: "alert", name: changeFailedTitle(f, content.plan.name) } }],
};
