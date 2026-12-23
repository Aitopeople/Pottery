import type { ComponentProps } from "react";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderCommits } from "../../test/first-commit.tsx";
import { play, type Step } from "../../test/play.ts";
import { renderStory, storyNames, type StoryModule } from "../../test/stories.tsx";
import { ToastProvider } from "@/components/ui/toast";
import { createFormat } from "@/lib/format";
import { contentIn, sampleNow } from "./content";
import { BillingPage } from "./page";
import * as stories from "./page.stories";
import { InvoiceTable } from "./parts/InvoiceTable";
import { addDays, usageState } from "./parts/rules";
import type { BillingContent, UsageMeasure } from "./parts/types";
import {
  changeFailedTitle,
  changePlanLabel,
  chooseLabel,
  downloadLabel,
  overTitle,
  pastDueSentence,
  paymentFailedTitle,
  paymentRecoveredToast,
  resumeLabel,
  retryFailedTitle,
  retryLabel,
  scheduledToast,
  switchedToast,
  switchLabel,
  updateMethodLabel,
} from "./parts/words";
import item from "./registry-item.json";

const f = createFormat();
const content = contentIn(f);
const mod = stories as unknown as StoryModule;
const setLocale = (value?: string) => {
  if (value === undefined) delete (globalThis as { __POTTERY_LOCALE__?: unknown }).__POTTERY_LOCALE__;
  else (globalThis as { __POTTERY_LOCALE__?: unknown }).__POTTERY_LOCALE__ = value;
};
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const exact = (text: string) => new RegExp(`^${escape(text)}$`);
afterEach(() => setLocale(undefined));

const story = (args: Record<string, unknown>) => ({ ...mod, Case: { args } }) as StoryModule;
const withContent = (patch: Partial<BillingContent>) => ({ ...content, ...patch });
const code = content.currency.code;
const messages = content.usage.find((m) => m.id === "messages")!;
const seats = content.usage.find((m) => m.id === "seats")!;
const usageWith = (id: string, patch: Partial<UsageMeasure>) => content.usage.map((m) => (m.id === id ? { ...m, ...patch } : m));
const failedInvoices = content.invoices.map((inv, i) => (i === 0 ? { ...inv, status: "failed" as const } : inv));
const failed = failedInvoices[0];
const plans = content.plans!;

describe("billing-page: the Korean example's part", () => {
  it("renders no TaxDetails on the English page", () => {
    renderStory(mod, "Default");
    expect(content.taxDetails).toEqual([]);
    expect(screen.getByRole("heading", { level: 2, name: "Invoices" })).toBeTruthy();
    expect(document.querySelector('[data-part="tax-details"]')).toBeNull();
    expect(screen.queryByRole("heading", { name: "Tax invoice details" })).toBeNull();
  });

  it("renders it on the Korean page: the business number, the company and where tax invoices go", async () => {
    setLocale("ko");
    vi.resetModules();
    const korean = (await import("./page.stories")) as unknown as StoryModule;
    const koContent = (await import("./content")).contentIn(createFormat());
    renderStory(korean, "Default");
    const card = document.querySelector<HTMLElement>('[data-part="tax-details"]')!;
    expect(within(card).getByRole("heading", { name: "세금계산서 발행 정보" })).toBeTruthy();
    expect(card.textContent).toContain(koContent.taxDetails[0].businessNumber);
    expect(within(card).getByRole("button", { name: "세금계산서 발행 정보 수정" })).toBeTruthy();
  });
});

describe("billing-page: usage against each limit", () => {
  it("works out where each measure stands", () => {
    const m = (used: number, limit?: number) => ({ ...messages, used, limit });
    expect([m(10), m(7_999, 10_000), m(8_000, 10_000), m(10_000, 10_000), m(10_001, 10_000)].map(usageState)).toEqual(["unlimited", "ok", "near", "full", "over"]);
  });

  it("near the limit, says in words how much is left and until when", () => {
    renderStory(story({ content: withContent({ usage: usageWith("messages", { used: 8_600 }) }) }), "Case");
    const meter = screen.getByRole("meter", { name: messages.label });
    expect(meter.getAttribute("aria-valuetext")).toBe("8,600 of 10,000 messages, Close to the limit");
    expect(screen.getByText("1,400 messages left until Jun 20.")).toBeTruthy();
    // Nothing is over: no notice.
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("past a billed limit, a notice and the meter say how much over and what it costs", () => {
    renderStory(story({ content: withContent({ usage: usageWith("messages", { used: 10_450 }) }) }), "Case");
    const notice = screen.getByRole("alert", { name: overTitle(f, messages.label) });
    expect(notice.textContent).toContain(`Over by 450 messages. ${messages.overNote}`);
    expect(screen.getByRole("meter", { name: messages.label }).getAttribute("aria-valuetext")).toContain("Over the limit");
  });

  it("at a blocking limit, says there is none left and what is blocked, not near", () => {
    renderStory(story({ content: withContent({ usage: usageWith("seats", { used: seats.limit }) }) }), "Case");
    const meter = screen.getByRole("meter", { name: seats.label });
    expect(meter.getAttribute("aria-valuetext")).toBe("12 of 12 seats, At the limit");
    expect(screen.getByText(`None left. ${seats.overNote}`)).toBeTruthy();
  });

  it("writes a measure with no limit in words, without a meter", () => {
    renderStory(story({ content: withContent({ usage: usageWith("seats", { limit: undefined, used: 31 }) }) }), "Case");
    expect(screen.queryByRole("meter", { name: seats.label })).toBeNull();
    expect(screen.getByText("31 seats")).toBeTruthy();
    expect(screen.getByText("No limit on this plan.")).toBeTruthy();
  });
});

describe("billing-page: a failed payment", () => {
  it("says what failed, on which card, and what happens by when, with the failed row", () => {
    renderStory(mod, "PaymentFailed");
    const notice = screen.getByRole("alert", { name: paymentFailedTitle(f, f.money(failed.amount, code)) });
    expect(notice.textContent).toContain("the Visa card ending 4242");
    expect(notice.textContent).toContain(pastDueSentence(f, addDays(failed.issuedAt, content.notices.pastDue.graceDays), content.notices.pastDue.then));
    const table = screen.getByRole("table", { name: "Invoices" });
    const row = within(table).getByText(failed.number).closest("tr")!;
    expect(row.textContent).toContain("Failed");
    expect(within(notice).getByRole("button", { name: updateMethodLabel(f) })).toBeTruthy();
  });

  it("pays again: the notice goes, the row says Paid, and a toast says how much", async () => {
    const retryPayment = vi.fn(() => Promise.resolve());
    const user = userEvent.setup();
    renderStory(story({ content: withContent({ invoices: failedInvoices }), retryPayment }), "Case");
    await user.click(screen.getByRole("button", { name: retryLabel(f) }));
    expect(retryPayment).toHaveBeenCalledWith(failed.id);
    expect(await screen.findByRole("dialog", { name: paymentRecoveredToast(f, f.money(failed.amount, code)) })).toBeTruthy();
    expect(screen.queryByRole("alert", { name: paymentFailedTitle(f, f.money(failed.amount, code)) })).toBeNull();
    const row = within(screen.getByRole("table", { name: "Invoices" })).getByText(failed.number).closest("tr")!;
    expect(row.textContent).toContain("Paid");
  });

  it("failing again keeps the invoice failed and says nothing was charged, the deadline still there", async () => {
    const user = userEvent.setup();
    renderStory(story({ content: withContent({ invoices: failedInvoices }), retryPayment: () => Promise.reject(new Error("declined")) }), "Case");
    await user.click(screen.getByRole("button", { name: retryLabel(f) }));
    const notice = await screen.findByRole("alert", { name: retryFailedTitle(f) });
    expect(notice.textContent).toContain("Nothing was charged");
    expect(notice.textContent).toContain("If it isn't paid by");
    expect(within(notice).getByRole("button", { name: retryLabel(f) })).toBeTruthy();
  });

  it("changing the payment method is the provider's screen: the page calls out and takes no card details", async () => {
    const onUpdatePaymentMethod = vi.fn();
    const user = userEvent.setup();
    renderStory(story({ content: withContent({ invoices: failedInvoices }), onUpdatePaymentMethod }), "Case");
    expect(document.querySelectorAll("input, textarea, select").length).toBe(0);
    await user.click(within(screen.getByRole("alert", { name: paymentFailedTitle(f, f.money(failed.amount, code)) })).getByRole("button", { name: updateMethodLabel(f) }));
    expect(onUpdatePaymentMethod).toHaveBeenCalledTimes(1);
  });
});

describe("billing-page: changing the plan", () => {
  const up = plans.options.find((o) => o.price > content.plan.price)!;
  const down = plans.options.find((o) => o.price < content.plan.price)!;

  it("closes an open plan confirmation when management permission is revoked", async () => {
    const changePlan = vi.fn(async () => {});
    const view = (manage: boolean) => (
      <ToastProvider>
        <BillingPage content={withContent({ can: { ...content.can, manage } })} changePlan={changePlan} />
      </ToastProvider>
    );
    const user = userEvent.setup();
    const { rerender } = render(view(true));
    await user.click(screen.getByRole("button", { name: changePlanLabel(f) }));
    await user.click(screen.getByRole("button", { name: chooseLabel(f, up.name) }));
    expect(await screen.findByRole("alertdialog")).toBeTruthy();
    rerender(view(false));
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(screen.queryByRole("button", { name: chooseLabel(f, up.name) })).toBeNull();
    expect(changePlan).not.toHaveBeenCalled();
  });

  it("an upgrade applies now: the confirm says so, then the plan is the new one and a toast says it", async () => {
    const changePlan = vi.fn(() => Promise.resolve());
    const user = userEvent.setup();
    renderStory(story({ changePlan }), "Case");
    await user.click(screen.getByRole("button", { name: changePlanLabel(f) }));
    // The plans take focus; the current one says so and has no button.
    expect(document.activeElement).toBe(screen.getByRole("heading", { level: 2, name: "Choose a plan" }));
    expect(screen.queryByRole("button", { name: chooseLabel(f, content.plan.name) })).toBeNull();
    await user.click(screen.getByRole("button", { name: chooseLabel(f, up.name) }));
    const dialog = await screen.findByRole("alertdialog", { name: `Switch to ${up.name}?` });
    expect(dialog.textContent).toContain("starts as soon as you switch");
    await user.click(within(dialog).getByRole("button", { name: switchLabel(f, up.name) }));
    expect(changePlan).toHaveBeenCalledWith(up.id);
    expect(await screen.findByRole("dialog", { name: switchedToast(f, up.name) })).toBeTruthy();
    expect(screen.getByText(up.name, { selector: "span" })).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "Choose a plan" })).toBeNull();
  });

  it("a downgrade starts when the period ends: the plan stays, and the page says what changes and when", async () => {
    const user = userEvent.setup();
    renderStory(story({ changePlan: () => Promise.resolve() }), "Case");
    await user.click(screen.getByRole("button", { name: changePlanLabel(f) }));
    await user.click(screen.getByRole("button", { name: chooseLabel(f, down.name) }));
    const dialog = await screen.findByRole("alertdialog", { name: `Switch to ${down.name}?` });
    expect(dialog.textContent).toContain(`Until then you keep ${content.plan.name}`);
    await user.click(within(dialog).getByRole("button", { name: switchLabel(f, down.name) }));
    expect(await screen.findByRole("dialog", { name: scheduledToast(f, down.name, content.plan.next!.at) })).toBeTruthy();
    expect(screen.getByText(`${down.name} from Jun 20`)).toBeTruthy();
    expect(screen.getByText(content.plan.name, { selector: "span" })).toBeTruthy();
  });

  it("a change that could not be made keeps the plan and says so in the dialog", async () => {
    const user = userEvent.setup();
    renderStory(story({ changePlan: () => Promise.reject(new Error("offline")) }), "Case");
    await user.click(screen.getByRole("button", { name: changePlanLabel(f) }));
    await user.click(screen.getByRole("button", { name: chooseLabel(f, up.name) }));
    const dialog = await screen.findByRole("alertdialog");
    await user.click(within(dialog).getByRole("button", { name: switchLabel(f, up.name) }));
    expect(await within(dialog).findByRole("alert", { name: changeFailedTitle(f, content.plan.name) })).toBeTruthy();
    expect(within(dialog).getByRole("button", { name: switchLabel(f, up.name) })).toBeTruthy();
  });
});

describe("billing-page: the other conditions", () => {
  it("a canceled plan says until when, and Keep resumes it", async () => {
    const resumePlan = vi.fn(() => Promise.resolve());
    const user = userEvent.setup();
    renderStory({ ...mod, Canceling: { ...(mod.Canceling as object), args: { ...(mod.Canceling as { args: object }).args, resumePlan } } } as StoryModule, "Canceling");
    expect(screen.getByRole("alert", { name: `${content.plan.name} ends on Jun 20` })).toBeTruthy();
    await user.click(screen.getByRole("button", { name: resumeLabel(f, content.plan.name) }));
    expect(resumePlan).toHaveBeenCalledTimes(1);
    expect(await screen.findByRole("dialog", { name: `${content.plan.name} continues` })).toBeTruthy();
    expect(screen.queryByRole("alert", { name: `${content.plan.name} ends on Jun 20` })).toBeNull();
  });

  it("a trial says how many days are left and what happens after", () => {
    renderStory(mod, "Trial");
    const notice = screen.getByRole("status", { name: "5 days left in your trial" });
    expect(notice.textContent).toContain(content.notices.trialThen);
    expect(screen.getByRole("heading", { name: "No invoices yet" })).toBeTruthy();
  });

  it("the free plan has no payment method and says what changes on a paid plan, in place of an empty table", () => {
    renderStory(mod, "FreePlan");
    expect(screen.queryByRole("heading", { name: "Payment method" })).toBeNull();
    expect(screen.queryByRole("table", { name: "Invoices" })).toBeNull();
    expect(screen.getByRole("heading", { name: "Nothing to pay on Basic" })).toBeTruthy();
  });

  it("someone who may not pay sees the amounts, no buttons, and whom to ask", () => {
    renderStory(mod, "ReadOnly");
    expect(screen.getByText(new RegExp(escape(content.can.ask)))).toBeTruthy();
    for (const name of [retryLabel(f), updateMethodLabel(f), changePlanLabel(f)]) expect(screen.queryByRole("button", { name })).toBeNull();
    expect(screen.getByRole("alert", { name: paymentFailedTitle(f, f.money(failed.amount, code)) })).toBeTruthy();
    // Reading is not paying: invoices still download.
    expect(screen.getByRole("button", { name: downloadLabel(f, content.invoices[0].number) })).toBeTruthy();
  });

  it("when only the invoices fail, the plan and usage still show", () => {
    renderStory(mod, "InvoicesError");
    expect(screen.getByRole("alert", { name: "Couldn't load the invoices" })).toBeTruthy();
    expect(screen.getByRole("heading", { level: 2, name: "Plan" })).toBeTruthy();
    expect(screen.getByRole("meter", { name: messages.label })).toBeTruthy();
  });

  it("never says there are no invoices while they load", () => {
    renderStory(mod, "Loading");
    expect(screen.getByRole("status", { name: "Loading billing" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Jump to invoices" }).hasAttribute("disabled")).toBe(true);
    expect(screen.queryByText("No invoices yet")).toBeNull();
    renderStory(story({ invoicesStatus: "loading", content: withContent({ invoices: [] }) }), "Case");
    expect(screen.queryByText("No invoices yet")).toBeNull();
  });

  it("writes every amount in the content's currency, never the example's", () => {
    renderStory(story({ content: withContent({ currency: { code: "USD", tax: "plus tax" } }) }), "Case");
    expect(screen.getByText(/\$99,000\.00 a month \(plus tax\)/)).toBeTruthy();
    expect(document.body.textContent).not.toContain("₩99,000");
  });

  it("counts days left from now", () => {
    renderStory(story({ content: withContent({ plan: { ...content.plan, next: undefined, trialEndsAt: addDays(sampleNow, 1) } }) }), "Case");
    expect(screen.getByRole("status", { name: "1 day left in your trial" })).toBeTruthy();
  });
});

it("billing-page on a product's Korean page writes Korean text, money and dates", async () => {
  document.documentElement.lang = "ko";
  try {
    render(<ToastProvider><BillingPage now={sampleNow} retryPayment={async () => {}} changePlan={async () => {}} onUpdatePaymentMethod={() => {}} onDownloadInvoice={() => {}} /></ToastProvider>);
    await userEvent.setup().click(screen.getByRole("button", { name: "요금제 변경" }));
    const text = document.body.textContent!;
    for (const ko of ["결제 수단", "세금계산서 발행 정보", "월 99,000원 (부가세 포함)", "6월 20일, 99,000원", "10,000건 중 4,350건", "2026년 5월 20일", "2026. 5. 20. ~ 2026. 6. 19.", "요금제 선택"]) expect(text).toContain(ko);
    expect(text).not.toContain("₩");
    expect(text.match(/\b(Billing|Plan|Usage|Seats|Storage|Invoices?|Paid|Download|Change|Close|Free|Price|Next|Previous|May|Jun)\b/g)).toBeNull();
  } finally {
    cleanup();
    document.documentElement.lang = "";
  }
});

/*
 * Design §7.2: the flows depend on content, not on the example's words. The stories are loaded again with
 * content.ts swapped for another product's (a CI service billed in dollars); every story is rendered and its flow
 * played the way `pottery verify` plays it (targets by role and accessible name, a string matching as a
 * case-insensitive substring), and none of the example's sample terms may show on the page.
 */
describe("billing-page: nothing from before shows, even for one frame", () => {
  it("shows the loaded plan at once, never the one the page had before", () => {
    const services = { retryPayment: async () => {}, changePlan: async () => {}, resumePlan: async () => {} };
    const page = (props: Partial<ComponentProps<typeof BillingPage>>) => <ToastProvider><BillingPage now={sampleNow} {...services} {...props} /></ToastProvider>;
    const view = renderCommits(page({ status: "loading" }));
    const loaded = withContent({ plan: { id: "loaded", name: "Loaded plan", price: 5_000, period: "month" }, plans: undefined });
    const first = view.show(page({ content: loaded }));
    expect(first).toContain("Loaded plan");
    expect(first).not.toContain(content.plan.name);
  });

  it("goes to the last page at once when fewer invoices remain", () => {
    const table = (count: number) => <InvoiceTable invoices={content.invoices.slice(0, count)} currency={code} pageSize={1} empty={{ title: "None", description: "None" }} />;
    const view = renderCommits(table(3));
    act(() => screen.getByRole("button", { name: /3/ }).click());
    expect(document.body.textContent).toContain(content.invoices[2].number);
    expect(view.show(table(2))).toContain(content.invoices[1].number);
  });
});

describe("billing-page: the flows find their targets in another product's content", async () => {
  vi.resetModules();
  vi.doMock("./content", () => import("./test/build-minutes-content"));
  const other = (await import("./page.stories")) as unknown as StoryModule;
  const otherContent = (await import("./test/build-minutes-content")).contentIn(f);
  vi.doUnmock("./content");
  vi.resetModules();
  const flows = storyNames(other).filter((name) => typeof (other[name] as { flow?: unknown }).flow === "function");
  const terms = item.meta.template.sampleTerms.map((t) => t.toLowerCase());

  it("plays every flow the page ships (the design's must-ship ones among them)", () => {
    expect(flows).toEqual(expect.arrayContaining(["NearLimit", "PaymentFailed", "PaymentRetrying", "PaymentRetryFailed", "PaymentRecovered", "ChangePlan", "ChangePlanFailed"]));
  });

  it("the swapped content is the other product's, in its own currency", () => {
    expect(otherContent.currency.code).toBe("USD");
  });

  for (const name of storyNames(other)) {
    it(`${name} finds every target, and no sample term of the example shows`, async () => {
      renderStory(other, name);
      expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(otherContent.text.title);
      const flow = (other[name] as { flow?: () => Step[] }).flow;
      if (flow) await play(flow());
      const text = document.body.textContent!.toLowerCase();
      expect(terms.filter((t) => text.includes(t))).toEqual([]);
      expect(text).not.toContain("₩");
    });
  }
});
