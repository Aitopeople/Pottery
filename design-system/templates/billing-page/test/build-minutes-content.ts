import type { Format } from "@/lib/format";
import type { BillingContent, CurrentPlan, Invoice, UsageMeasure } from "../parts/types";

/*
 * Another product's billing, for the design's §7.2 check: a CI service billed in dollars, tax added on top, by
 * build minutes, artifact storage and concurrent jobs, on the 3rd of each month. It shares no word with the
 * example (no messages, no Growth plan), so a page built from it that still says one of the example's sample
 * terms leaked it.
 */

export const sampleNow = new Date(2026, 8, 9, 15, 30);
const periodStart = new Date(2026, 8, 3);
const nextPayment = new Date(2026, 9, 3);

const plan: CurrentPlan = { id: "team", name: "Team", price: 240, period: "month", next: { at: nextPayment, amount: 240 } };

const minutes = { en: { one: "build minute", other: "build minutes" }, ko: { noun: "", counter: "분" } };
const jobs = { en: { one: "concurrent job", other: "concurrent jobs" }, ko: { noun: "동시 작업", counter: "개" } };
const gigabytes = { en: { one: "GB", other: "GB" }, ko: { noun: "", counter: "GB" } };

const measure = (f: Format, id: "minutes" | "jobs" | "artifacts", used: number, limit?: number): UsageMeasure => ({
  id,
  label: f.text({ en: { minutes: "Build minutes", jobs: "Concurrent jobs", artifacts: "Artifact storage" }, ko: { minutes: "빌드 시간", jobs: "동시 작업", artifacts: "아티팩트 저장소" } })[id],
  used,
  limit,
  unit: id === "minutes" ? minutes : id === "jobs" ? jobs : gigabytes,
  resetsAt: id === "minutes" ? nextPayment : undefined,
  over: id === "minutes" ? "billed" : "blocked",
  overNote: f.text({
    en: { minutes: "Extra minutes are $0.008 each, added to the next invoice.", jobs: "More builds wait in line until a job finishes.", artifacts: "Old artifacts are kept, new ones are not stored." },
    ko: { minutes: "넘은 시간은 분당 $0.008로 다음 청구서에 더해져요.", jobs: "작업이 끝날 때까지 다른 빌드는 줄을 서요.", artifacts: "기존 아티팩트는 남고 새 아티팩트는 저장되지 않아요." },
  })[id],
});

function monthly(count: number, amount: number): Invoice[] {
  return Array.from({ length: count }, (_, i) => {
    const start = new Date(periodStart.getFullYear(), periodStart.getMonth() - i, 3);
    const end = new Date(start.getFullYear(), start.getMonth() + 1, 2);
    return { id: `by-${i}`, number: `BY-${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, "0")}`, issuedAt: start, period: { start, end }, amount, status: "paid" as const };
  });
}

export const contentIn = (f: Format): BillingContent => ({
  text: { title: f.text({ en: "Plan and billing", ko: "요금과 청구" }), description: f.text({ en: "Buildyard for the platform team", ko: "플랫폼 팀의 빌드야드" }) },
  plan,
  currency: { code: "USD", tax: f.text({ en: "plus sales tax", ko: "세금 별도" }) },
  usage: [measure(f, "minutes", 6_200, 20_000), measure(f, "jobs", 3, 8), measure(f, "artifacts", 41, 100)],
  invoices: monthly(5, 240),
  paymentMethod: { kind: "card", label: f.text({ en: "Company card", ko: "회사 카드" }), brand: "Mastercard", last4: "5100", expires: "11/2029" },
  plans: {
    options: [
      { id: "starter", name: "Starter", price: 0, period: "month", summary: f.text({ en: "For side projects", ko: "개인 프로젝트에 알맞아요" }), features: f.text({ en: ["2,000 build minutes", "1 concurrent job"], ko: ["빌드 2,000분", "동시 작업 1개"] }) },
      { id: "team", name: "Team", price: 240, period: "month", summary: f.text({ en: "For one product team", ko: "제품 팀 하나에 알맞아요" }), features: f.text({ en: ["20,000 build minutes", "8 concurrent jobs"], ko: ["빌드 20,000분", "동시 작업 8개"] }) },
      { id: "business", name: "Business", price: 900, period: "month", summary: f.text({ en: "For many teams", ko: "여러 팀에 알맞아요" }), features: f.text({ en: ["100,000 build minutes", "Unlimited concurrent jobs"], ko: ["빌드 100,000분", "동시 작업 무제한"] }) },
    ],
    upgrade: "now",
    downgrade: "next-period",
  },
  notices: {
    pastDue: { graceDays: 10, then: f.text({ en: "builds pause", ko: "빌드가 멈춰요" }) },
    trialThen: f.text({ en: "the account moves to Starter", ko: "Starter로 바뀌어요" }),
    cancelThen: f.text({ en: "the account moves to Starter", ko: "Starter로 바뀌어요" }),
  },
  can: { manage: true, ask: f.text({ en: "an account admin", ko: "계정 관리자" }) },
  taxDetails: [],
});

export const samplesIn = (f: Format) => ({
  free: { plan: { id: "starter", name: "Starter", price: 0, period: "month" } satisfies CurrentPlan, usage: [measure(f, "minutes", 300, 2_000), measure(f, "jobs", 1, 1)] },
  unlimited: {
    plan: { id: "business", name: "Business", price: 900, period: "month", next: { at: nextPayment, amount: 900 } } satisfies CurrentPlan,
    usage: [measure(f, "minutes", 31_000, 100_000), measure(f, "jobs", 14)],
  },
  manyInvoices: monthly(20, 240),
  longest: {
    plan: { ...plan, name: f.text({ en: "Team Enterprise Agreement (self-hosted runners and audit export)", ko: "Team 엔터프라이즈 계약(자체 러너와 감사 기록 내보내기 포함)" }), price: 4_812_345_678, period: "year" } satisfies CurrentPlan,
    invoices: monthly(2, 4_812_345_678),
  },
});
