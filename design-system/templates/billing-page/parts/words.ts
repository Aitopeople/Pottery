import { formatDate, formatMoney, josa } from "@/lib/format";
import { sample } from "@/lib/sample";
import type { BillingPeriod, InvoiceStatus } from "./types";

/*
 * The page's own sentences, written from what content.ts calls the plan, the measures and the currency. They are
 * here, not inline, because the stories' flows find buttons, alerts and toasts by the same words: a flow that
 * presses "Choose Scale" through these functions still finds it after content.ts is rewritten for another
 * product.
 */

/** An amount in the content's currency: "₩99,000", "99,000원". */
export const money = (amount: number, currency: string) => formatMoney(amount, { currency });

/** A price and how it repeats: "₩99,000 a month", "월 99,000원". */
export const perPeriod = (price: string, period: BillingPeriod) =>
  period === "month" ? sample({ en: `${price} a month`, ko: `월 ${price}` }) : sample({ en: `${price} a year`, ko: `연 ${price}` });

/** A date in the page's sentences: "Jun 20", "6월 20일". */
export const day = (date: Date) => formatDate(date, "short");

/** The sections' titles. */
export const sectionTitles = () => ({
  plan: sample({ en: "Plan", ko: "요금제" }),
  usage: sample({ en: "Usage", ko: "사용량" }),
  paymentMethod: sample({ en: "Payment method", ko: "결제 수단" }),
  invoices: sample({ en: "Invoices", ko: "청구서" }),
  plans: sample({ en: "Choose a plan", ko: "요금제 선택" }),
  taxDetails: sample({ en: "Tax invoice details", ko: "세금계산서 발행 정보" }),
});

export const invoiceStatusLabels = (): Record<InvoiceStatus, string> =>
  sample({
    en: { paid: "Paid", open: "Unpaid", failed: "Failed", refunded: "Refunded" },
    ko: { paid: "결제됨", open: "미결제", failed: "결제 실패", refunded: "환불됨" },
  });

/* Plan change */

/** CurrentPlan's button that opens the plans. */
export const changePlanLabel = () => sample({ en: "Change plan", ko: "요금제 변경" });
/** A plan card's button: "Choose Scale". */
export const chooseLabel = (name: string) => sample({ en: `Choose ${name}`, ko: `${name} 선택` });
/** The confirm dialog's title and its button. */
export const switchTitle = (name: string) => sample({ en: `Switch to ${name}?`, ko: `${josa(name, "으로/로")} 바꿀까요?` });
export const switchLabel = (name: string) => sample({ en: `Switch to ${name}`, ko: `${josa(name, "으로/로")} 바꾸기` });
export const switchingLabel = () => sample({ en: "Switching…", ko: "바꾸는 중…" });
/** The toast once a change applies now, and once it is set for the next period. */
export const switchedToast = (name: string) => sample({ en: `You're on ${name} now`, ko: `${josa(name, "으로/로")} 바꿨어요` });
export const scheduledToast = (name: string, date: Date) => sample({ en: `${name} starts on ${day(date)}`, ko: `${day(date)}부터 ${josa(name, "으로/로")} 바뀌어요` });
/** In the confirm dialog when the change could not be made: the plan stays. */
export const changeFailedTitle = (current: string) =>
  sample({ en: `Couldn't change the plan. You're still on ${current}`, ko: `요금제를 바꾸지 못했어요. ${current} 요금제를 계속 써요` });

/* A failed payment */

export const paymentFailedTitle = (amount: string) => sample({ en: `A payment of ${amount} didn't go through`, ko: `${amount} 결제가 되지 않았어요` });
/** What happens to an unpaid invoice, and by when: "If it isn't paid by May 27, sending stops until it's paid." */
export const pastDueSentence = (deadline: Date, then: string) => sample({ en: `If it isn't paid by ${day(deadline)}, ${then}.`, ko: `${day(deadline)}까지 결제되지 않으면 ${then}.` });
export const paymentFailedBody = (issued: Date, method?: string) =>
  sample({
    en: `${method ? `We couldn't charge ${method}` : "The payment failed"} on ${day(issued)}.`,
    ko: `${day(issued)}에 ${method ? `${josa(method, "으로/로")} ` : ""}결제하지 못했어요.`,
  });
/** The card a payment was tried on: "the Visa card ending 4242". */
export const cardName = (brand: string, last4: string) => sample({ en: `the ${brand} card ending ${last4}`, ko: `${brand} 카드(끝자리 ${last4})` });
export const retryLabel = () => sample({ en: "Retry payment", ko: "다시 결제하기" });
export const retryingLabel = () => sample({ en: "Retrying payment…", ko: "다시 결제하는 중…" });
export const retryFailedTitle = () => sample({ en: "The payment didn't go through again", ko: "이번에도 결제되지 않았어요" });
export const retryFailedBody = () =>
  sample({
    en: "Nothing was charged. Change the payment method, or try again later.",
    ko: "결제된 금액은 없어요. 결제 수단을 바꾸거나 잠시 뒤 다시 시도해 주세요.",
  });
export const paymentRecoveredToast = (amount: string) => sample({ en: `Paid ${amount}. Thank you`, ko: `${josa(amount, "을/를")} 결제했어요` });
/** The payment provider's own screen. */
export const updateMethodLabel = () => sample({ en: "Change payment method", ko: "결제 수단 바꾸기" });

/* Limits, trial, cancellation */

export const overTitle = (label: string) => sample({ en: `${label}: over the limit`, ko: `${josa(label, "이/가")} 한도를 넘었어요` });
export const trialTitle = (days: number) =>
  days === 0
    ? sample({ en: "Your trial ends today", ko: "체험 기간이 오늘 끝나요" })
    : sample({ en: `${days} ${days === 1 ? "day" : "days"} left in your trial`, ko: `체험 기간이 ${days}일 남았어요` });
export const trialBody = (ends: Date, then: string) => sample({ en: `The trial ends on ${day(ends)}. Then ${then}.`, ko: `체험은 ${day(ends)}에 끝나요. 그 뒤에는 ${then}.` });
export const cancelTitle = (name: string, ends: Date) => sample({ en: `${name} ends on ${day(ends)}`, ko: `${name} 요금제가 ${day(ends)}에 끝나요` });
export const cancelBody = (then: string) =>
  sample({ en: `You can use it as now until then, and nothing more is charged. After that, ${then}.`, ko: `그때까지는 지금처럼 쓸 수 있고, 더 결제되지 않아요. 그 뒤에는 ${then}.` });
export const resumeLabel = (name: string) => sample({ en: `Keep ${name}`, ko: `${name} 계속 쓰기` });
export const resumingLabel = () => sample({ en: "Keeping it…", ko: "되돌리는 중…" });
export const resumedToast = (name: string) => sample({ en: `${name} continues`, ko: `${name} 요금제를 계속 써요` });
export const resumeFailedTitle = (name: string) => sample({ en: `Couldn't keep ${name}`, ko: `${name} 요금제를 되돌리지 못했어요` });

/** Said when a service could not be reached, under the alert's title. */
export const tryAgain = () => sample({ en: "Check your connection and try again.", ko: "연결을 확인하고 다시 시도해 주세요." });

/* Invoices */

export const downloadLabel = (number: string) => sample({ en: `Download invoice ${number}`, ko: `${number} 청구서 내려받기` });
