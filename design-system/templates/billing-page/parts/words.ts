import { josa, type Format } from "@/lib/format";
import type { BillingPeriod, InvoiceStatus } from "./types";

/*
 * The page's own sentences, written from what content.ts calls the plan, the measures and the currency. They are
 * here, not inline, because the stories' flows find buttons, alerts and toasts by the same words: a flow that
 * presses "Choose Scale" through these functions still finds it after content.ts is rewritten for another
 * product. Each takes the page's `Format` first (`useFormat()`, or `createFormat()` in a story).
 */

/** A price and how it repeats: "₩99,000 a month", "월 99,000원". */
export const perPeriod = (f: Format, price: string, period: BillingPeriod) =>
  period === "month" ? f.text({ en: `${price} a month`, ko: `월 ${price}` }) : f.text({ en: `${price} a year`, ko: `연 ${price}` });

/** A calendar date in the page's sentences: "Jun 20", "6월 20일". */
export const day = (f: Format, date: Date) => f.day(date, "short");

/** The sections' titles. */
export const sectionTitles = (f: Format) => ({
  plan: f.text({ en: "Plan", ko: "요금제" }),
  usage: f.text({ en: "Usage", ko: "사용량" }),
  paymentMethod: f.text({ en: "Payment method", ko: "결제 수단" }),
  invoices: f.text({ en: "Invoices", ko: "청구서" }),
  plans: f.text({ en: "Choose a plan", ko: "요금제 선택" }),
  taxDetails: f.text({ en: "Tax invoice details", ko: "세금계산서 발행 정보" }),
});

export const invoiceStatusLabels = (f: Format): Record<InvoiceStatus, string> =>
  f.text({
    en: { paid: "Paid", open: "Unpaid", failed: "Failed", refunded: "Refunded" },
    ko: { paid: "결제됨", open: "미결제", failed: "결제 실패", refunded: "환불됨" },
  });

/* Plan change */

/** CurrentPlan's button that opens the plans. */
export const changePlanLabel = (f: Format) => f.text({ en: "Change plan", ko: "요금제 변경" });
/** A plan card's button: "Choose Scale". */
export const chooseLabel = (f: Format, name: string) => f.text({ en: `Choose ${name}`, ko: `${name} 선택` });
/** The confirm dialog's title and its button. */
export const switchTitle = (f: Format, name: string) => f.text({ en: `Switch to ${name}?`, ko: `${josa(name, "으로/로")} 바꿀까요?` });
export const switchLabel = (f: Format, name: string) => f.text({ en: `Switch to ${name}`, ko: `${josa(name, "으로/로")} 바꾸기` });
export const switchingLabel = (f: Format) => f.text({ en: "Switching…", ko: "바꾸는 중…" });
/** The toast once a change applies now, and once it is set for the next period. */
export const switchedToast = (f: Format, name: string) => f.text({ en: `You're on ${name} now`, ko: `${josa(name, "으로/로")} 바꿨어요` });
export const scheduledToast = (f: Format, name: string, date: Date) => f.text({ en: `${name} starts on ${day(f, date)}`, ko: `${day(f, date)}부터 ${josa(name, "으로/로")} 바뀌어요` });
/** In the confirm dialog when the change could not be made: the plan stays. */
export const changeFailedTitle = (f: Format, current: string) =>
  f.text({ en: `Couldn't change the plan. You're still on ${current}`, ko: `요금제를 바꾸지 못했어요. ${current} 요금제를 계속 써요` });

/* A failed payment */

export const paymentFailedTitle = (f: Format, amount: string) => f.text({ en: `A payment of ${amount} didn't go through`, ko: `${amount} 결제가 되지 않았어요` });
/** What happens to an unpaid invoice, and by when: "If it isn't paid by May 27, sending stops until it's paid." */
export const pastDueSentence = (f: Format, deadline: Date, then: string) => f.text({ en: `If it isn't paid by ${day(f, deadline)}, ${then}.`, ko: `${day(f, deadline)}까지 결제되지 않으면 ${then}.` });
export const paymentFailedBody = (f: Format, issued: Date, method?: string) =>
  f.text({
    en: `${method ? `We couldn't charge ${method}` : "The payment failed"} on ${day(f, issued)}.`,
    ko: `${day(f, issued)}에 ${method ? `${josa(method, "으로/로")} ` : ""}결제하지 못했어요.`,
  });
/** The card a payment was tried on: "the Visa card ending 4242". */
export const cardName = (f: Format, brand: string, last4: string) => f.text({ en: `the ${brand} card ending ${last4}`, ko: `${brand} 카드(끝자리 ${last4})` });
export const retryLabel = (f: Format) => f.text({ en: "Retry payment", ko: "다시 결제하기" });
export const retryingLabel = (f: Format) => f.text({ en: "Retrying payment…", ko: "다시 결제하는 중…" });
export const retryFailedTitle = (f: Format) => f.text({ en: "The payment didn't go through again", ko: "이번에도 결제되지 않았어요" });
export const retryFailedBody = (f: Format) =>
  f.text({
    en: "Nothing was charged. Change the payment method, or try again later.",
    ko: "결제된 금액은 없어요. 결제 수단을 바꾸거나 잠시 뒤 다시 시도해 주세요.",
  });
export const paymentRecoveredToast = (f: Format, amount: string) => f.text({ en: `Paid ${amount}. Thank you`, ko: `${josa(amount, "을/를")} 결제했어요` });
/** The payment provider's own screen. */
export const updateMethodLabel = (f: Format) => f.text({ en: "Change payment method", ko: "결제 수단 바꾸기" });

/* Limits, trial, cancellation */

export const overTitle = (f: Format, label: string) => f.text({ en: `${label}: over the limit`, ko: `${josa(label, "이/가")} 한도를 넘었어요` });
export const trialTitle = (f: Format, days: number) =>
  days === 0
    ? f.text({ en: "Your trial ends today", ko: "체험 기간이 오늘 끝나요" })
    : f.text({ en: `${days} ${days === 1 ? "day" : "days"} left in your trial`, ko: `체험 기간이 ${days}일 남았어요` });
export const trialBody = (f: Format, ends: Date, then: string) => f.text({ en: `The trial ends on ${day(f, ends)}. Then ${then}.`, ko: `체험은 ${day(f, ends)}에 끝나요. 그 뒤에는 ${then}.` });
export const cancelTitle = (f: Format, name: string, ends: Date) => f.text({ en: `${name} ends on ${day(f, ends)}`, ko: `${name} 요금제가 ${day(f, ends)}에 끝나요` });
export const cancelBody = (f: Format, then: string) =>
  f.text({ en: `You can use it as now until then, and nothing more is charged. After that, ${then}.`, ko: `그때까지는 지금처럼 쓸 수 있고, 더 결제되지 않아요. 그 뒤에는 ${then}.` });
export const resumeLabel = (f: Format, name: string) => f.text({ en: `Keep ${name}`, ko: `${name} 계속 쓰기` });
export const resumingLabel = (f: Format) => f.text({ en: "Keeping it…", ko: "되돌리는 중…" });
export const resumedToast = (f: Format, name: string) => f.text({ en: `${name} continues`, ko: `${name} 요금제를 계속 써요` });
export const resumeFailedTitle = (f: Format, name: string) => f.text({ en: `Couldn't keep ${name}`, ko: `${name} 요금제를 되돌리지 못했어요` });

/** Said when a service could not be reached, under the alert's title. */
export const tryAgain = (f: Format) => f.text({ en: "Check your connection and try again.", ko: "연결을 확인하고 다시 시도해 주세요." });

/* Invoices */

export const downloadLabel = (f: Format, number: string) => f.text({ en: `Download invoice ${number}`, ko: `${number} 청구서 내려받기` });
