import type { Format } from "@/lib/format";
import type { BillingContent, CurrentPlan, Invoice, InvoiceStatus, UsageMeasure } from "./parts/types";

/*
 * The example domain: a workspace's subscription to a notification-sending service (Pingpost), on the Growth
 * plan, paid by corporate card, billed on the 20th. This is the only file that knows it. To make the page yours,
 * rewrite this file: the plan and its price, the currency and how tax is written, what is measured against the
 * plan and what happens past each limit, the invoices, how the plan is paid, the plans to change to, and who may
 * change them. A value the brief does not give is asked about or marked as an assumption, never copied from here;
 * above all the currency and the tax wording.
 */

/** The moment the sample is set at: days left and deadlines are counted from it. Stories pass it as `now`. */
export const sampleNow = new Date(2026, 4, 24, 10, 0);

/** Billed on the 20th: this period is May 20 to Jun 19, and the next payment is on Jun 20. */
const periodStart = new Date(2026, 4, 20);
const nextPayment = new Date(2026, 5, 20);

const plan: CurrentPlan = { id: "growth", name: "Growth", price: 99_000, period: "month", next: { at: nextPayment, amount: 99_000 } };

const messages = { en: { one: "message", other: "messages" }, ko: { noun: "", counter: "건" } };
const seats = { en: { one: "seat", other: "seats" }, ko: { noun: "", counter: "석" } };
const gigabytes = { en: { one: "GB", other: "GB" }, ko: { noun: "", counter: "GB" } };

const labels = {
  en: { messages: "Messages sent", seats: "Seats", storage: "Storage" },
  ko: { messages: "발송 건수", seats: "좌석", storage: "저장 용량" },
};
const overNotes = {
  en: {
    messages: "Each message past the limit is billed at ₩9 on the next invoice.",
    seats: "New members can't join until a seat is free or you add seats.",
    storage: "New attachments can't be uploaded until there's room.",
  },
  ko: {
    messages: "한도를 넘은 발송은 건당 9원으로 다음 청구서에 더해져요.",
    seats: "좌석이 비거나 좌석을 늘려야 새 구성원이 들어올 수 있어요.",
    storage: "공간이 생길 때까지 새 첨부 파일을 올릴 수 없어요.",
  },
};

/** Messages are counted per period and billed past the limit; seats and storage do not reset and block past theirs. */
const measure = (f: Format, id: "messages" | "seats" | "storage", used: number, limit?: number): UsageMeasure => ({
  id,
  label: f.text(labels)[id],
  used,
  limit,
  unit: id === "messages" ? messages : id === "seats" ? seats : gigabytes,
  resetsAt: id === "messages" ? nextPayment : undefined,
  over: id === "messages" ? "billed" : "blocked",
  overNote: f.text(overNotes)[id],
});

/** Invoices issued on the 20th of each month, newest first, for the period up to the 19th of the next. */
function monthly(count: number, amount: (i: number) => number, status: (i: number) => InvoiceStatus = () => "paid"): Invoice[] {
  return Array.from({ length: count }, (_, i) => {
    const start = new Date(periodStart.getFullYear(), periodStart.getMonth() - i, 20);
    const end = new Date(start.getFullYear(), start.getMonth() + 1, 19);
    const yymm = `${String(start.getFullYear()).slice(2)}${String(start.getMonth() + 1).padStart(2, "0")}`;
    return { id: `inv-${yymm}`, number: `PP-${yymm}-${String(4180 - i * 37).padStart(5, "0")}`, issuedAt: start, period: { start, end }, amount: amount(i), status: status(i) };
  });
}

/** Most months are the plan's price; a few carry messages billed past the limit the period before. */
const extra = [0, 4_050, 0, 0, 12_600, 0];

/** The page in the reader's language. A product with one language can write plain strings. */
export const contentIn = (f: Format): BillingContent => ({
  text: {
    title: f.text({ en: "Billing", ko: "결제" }),
    description: f.text({ en: "Pingpost subscription for Oreum Commerce", ko: "오름커머스의 핑포스트 구독" }),
  },
  plan,
  currency: { code: "KRW", tax: f.text({ en: "VAT included", ko: "부가세 포함" }) },
  usage: [measure(f, "messages", 4_350, 10_000), measure(f, "seats", 9, 12), measure(f, "storage", 18.4, 50)],
  invoices: monthly(6, (i) => 99_000 + (extra[i] ?? 0)),
  paymentMethod: { kind: "card", label: f.text({ en: "Corporate card", ko: "법인카드" }), brand: "Visa", last4: "4242", expires: "08/2028" },
  plans: {
    // Ids are keys, not text: kept out of `f.text`, so pseudo-translation never touches them.
    options: [
      {
        id: "basic",
        name: "Basic",
        price: 0,
        period: "month",
        summary: f.text({ en: "For trying it out with a small team", ko: "작은 팀이 써 보기에 알맞아요" }),
        features: f.text({ en: ["500 messages a month", "3 seats", "1 GB of storage"], ko: ["한 달 500건 발송", "좌석 3석", "저장 용량 1GB"] }),
      },
      {
        id: "growth",
        name: "Growth",
        price: 99_000,
        period: "month",
        summary: f.text({ en: "For a team that sends every day", ko: "매일 보내는 팀에 알맞아요" }),
        features: f.text({ en: ["10,000 messages a month, then ₩9 each", "12 seats", "50 GB of storage"], ko: ["한 달 10,000건 발송, 넘으면 건당 9원", "좌석 12석", "저장 용량 50GB"] }),
      },
      {
        id: "scale",
        name: "Scale",
        price: 299_000,
        period: "month",
        summary: f.text({ en: "For several teams sending at volume", ko: "여러 팀이 많이 보낼 때 알맞아요" }),
        features: f.text({ en: ["50,000 messages a month, then ₩7 each", "Unlimited seats", "500 GB of storage"], ko: ["한 달 50,000건 발송, 넘으면 건당 7원", "좌석 무제한", "저장 용량 500GB"] }),
      },
    ],
    upgrade: "now",
    downgrade: "next-period",
  },
  notices: {
    pastDue: { graceDays: 7, then: f.text({ en: "sending stops until it's paid", ko: "발송이 멈추고, 결제하면 다시 보낼 수 있어요" }) },
    trialThen: f.text({ en: "the workspace moves to the free Basic plan, with 500 messages a month", ko: "무료 Basic 요금제로 바뀌고 한 달에 500건까지 보낼 수 있어요" }),
    cancelThen: f.text({ en: "the workspace moves to the free Basic plan, with 500 messages a month", ko: "무료 Basic 요금제로 바뀌고 한 달에 500건까지 보낼 수 있어요" }),
  },
  can: { manage: true, ask: f.text({ en: "the workspace owner, Jiwoo Han", ko: "워크스페이스 소유자 한지우 님" }) },
  // A Korean business gets a tax invoice for each payment, sent to its accounting address. English has none.
  taxDetails: f.text({ en: [], ko: [{ businessNumber: "123-45-67890", company: "주식회사 오름커머스", email: "tax@oreum.example" }] }),
});

/*
 * Values the stories use beyond the example's own. The flows and story variants read them from here, so a
 * content.ts rewritten for another product gives its own.
 */
export const samplesIn = (f: Format) => ({
  /** The free plan: what is measured on it, with no payment method and no invoices. */
  free: {
    plan: { id: "basic", name: "Basic", price: 0, period: "month" } satisfies CurrentPlan,
    usage: [measure(f, "messages", 120, 500), measure(f, "seats", 2, 3), measure(f, "storage", 0.3, 1)],
  },
  /** The top plan, where seats have no limit. */
  unlimited: {
    plan: { id: "scale", name: "Scale", price: 299_000, period: "month", next: { at: nextPayment, amount: 299_000 } } satisfies CurrentPlan,
    usage: [measure(f, "messages", 12_800, 50_000), measure(f, "seats", 31), measure(f, "storage", 84.2, 500)],
  },
  /** Two years of invoices: enough for four pages. One was refunded (charged twice). */
  manyInvoices: monthly(
    24,
    (i) => 99_000 + (extra[i % extra.length] ?? 0),
    (i) => (i === 9 ? "refunded" : "paid"),
  ),
  /** The longest real values: a plan name of a contract, an annual price of ten digits. */
  longest: {
    plan: {
      ...plan,
      name: f.text({
        en: "Growth Plus Annual (priority delivery, dedicated sender number and 24-hour support)",
        ko: "Growth 플러스 연간 약정(우선 발송, 전용 발신 번호, 24시간 지원 포함)",
      }),
      price: 1_234_567_890,
      period: "year",
      next: { at: new Date(2027, 4, 20), amount: 1_234_567_890 },
    } satisfies CurrentPlan,
    invoices: monthly(2, () => 1_234_567_890).map((inv) => ({ ...inv, number: `${inv.number}-ANNUAL-CONTRACT` })),
  },
});
