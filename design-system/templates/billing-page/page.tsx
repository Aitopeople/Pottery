import { useEffect, useLayoutEffect, useId, useMemo, useRef, useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { PageShell } from "@/components/ui/page-shell";
import { useToast } from "@/components/ui/toast";
import { sample } from "@/lib/sample";
import { ListError } from "../list-page/parts/ListError";
import { content as exampleContent } from "./content";
import { BillingLoading } from "./parts/BillingLoading";
import { actionRow, BillingNotice, errorFits, type Notice } from "./parts/BillingNotice";
import { CurrentPlan } from "./parts/CurrentPlan";
import { InvoiceTable } from "./parts/InvoiceTable";
import { PaymentMethod } from "./parts/PaymentMethod";
import { PlanOptions } from "./parts/PlanOptions";
import { addDays, daysUntil, direction, failedInvoice, usageState } from "./parts/rules";
import { TaxDetails } from "./parts/TaxDetails";
import type { BillingContent, BillingServices, Invoice, PlanOption } from "./parts/types";
import { usageSentence, UsageMeters } from "./parts/UsageMeters";
import {
  cancelBody,
  cancelTitle,
  cardName,
  day,
  money,
  overTitle,
  pastDueSentence,
  paymentFailedBody,
  paymentFailedTitle,
  paymentRecoveredToast,
  resumedToast,
  resumeFailedTitle,
  resumeLabel,
  resumingLabel,
  retryFailedBody,
  retryFailedTitle,
  retryingLabel,
  retryLabel,
  scheduledToast,
  switchedToast,
  trialBody,
  trialTitle,
  tryAgain,
  updateMethodLabel,
} from "./parts/words";

export interface BillingPageProps extends BillingServices {
  /** The subscription: plan, currency, usage, invoices, payment method, plans, conditions, rights (content.ts). */
  content?: BillingContent;
  /** `loading` before the first answer, `error` when it failed. Your loader's state; passed in, so each state can be shown alone. */
  status?: "ready" | "loading" | "error";
  /** The invoices' own state, when they load apart from the rest: the plan and usage show meanwhile. */
  invoicesStatus?: "ready" | "loading" | "error";
  /** Load again after an error. */
  onRetry?: () => void;
  /** Load the invoices again after they failed. */
  onRetryInvoices?: () => void;
  /** Downloads one invoice (a PDF from your billing provider). Without it there is no download column. */
  onDownloadInvoice?: (invoice: Invoice) => void | Promise<void>;
  /** Leads to where tax invoice details are changed (the Korean example's `TaxDetails`). */
  onEditTaxDetails?: () => void;
  /** Invoices per page. */
  invoicePageSize?: number;
  /** The moment days left and deadlines are counted from. The current time, unless a story fixes it. */
  now?: Date;
}

/**
 * Billing page: what plan we are on, how much of it we have used, and what we have been charged. The frame is
 * PageShell's, with no header action and no filters row. In this order: what needs doing (a failed payment, a
 * limit passed, a trial or a plan ending), how things stand (the plan, the usage), then the record (the payment
 * method and the invoices).
 *
 * Every change asks first or acts on one thing, and says what happened in place. Card details are never taken
 * here: changing the payment method is the product's `onUpdatePaymentMethod`, which leads to the payment
 * provider's own screen. The page never fetches: it calls the services it is given and shows what comes back.
 * Needs a ToastProvider around the app, for the notices that a change is done.
 */
export function BillingPage({
  content = exampleContent,
  status = "ready",
  invoicesStatus = "ready",
  onRetry = () => {},
  onRetryInvoices = () => {},
  retryPayment,
  changePlan,
  resumePlan,
  onUpdatePaymentMethod,
  onDownloadInvoice,
  onEditTaxDetails,
  invoicePageSize = 6,
  now: fixedNow,
}: BillingPageProps) {
  const toast = useToast();
  const now = useMemo(() => fixedNow ?? new Date(), [fixedNow]);
  const { currency, notices: rules, can, plans, paymentMethod, usage } = content;
  const code = currency.code;
  const manage = can.manage;

  // The sample's own store of what the services changed. With a server, the loader fetches again after each
  // change instead (queryClient.invalidateQueries), and these go.
  const [plan, setPlan] = useState(content.plan);
  const [invoices, setInvoices] = useState(content.invoices);
  useEffect(() => {
    setPlan(content.plan);
    setInvoices(content.invoices);
  }, [content.plan, content.invoices]);

  const [scheduled, setScheduled] = useState<{ name: string; at: Date } | undefined>();
  const [choosing, setChoosing] = useState(false);
  const [retry, setRetry] = useState<"idle" | "running" | "failed">("idle");
  const [resuming, setResuming] = useState(false);
  const [failure, setFailure] = useState<{ title: string; description: string } | null>(null);
  const revision = useRef(0);
  useLayoutEffect(() => {
    setChoosing(false);
    setFailure(null);
    setRetry("idle");
    setResuming(false);
    setScheduled(undefined);
    return () => { revision.current++; };
  }, [manage, status, content.plan.id, !!changePlan, !!resumePlan, !!retryPayment]);
  const failureId = useId();
  const invoicesRef = useRef<HTMLDivElement>(null);
  const planHeading = useRef<HTMLHeadingElement>(null);
  const plansHeading = useRef<HTMLHeadingElement>(null);

  // Opening the plans moves focus to them; closing moves it back to the plan.
  const opened = useRef(false);
  useEffect(() => {
    if (choosing) plansHeading.current?.focus();
    else if (opened.current) planHeading.current?.focus();
    opened.current = choosing;
  }, [choosing]);

  const free = plan.price === 0 && !plan.trialEndsAt;
  const canChange = manage && plans && plans.options.length > 1 && changePlan;
  const openPlans = canChange ? () => setChoosing(true) : undefined;
  const periodEnd = plan.next?.at ?? plan.cancelsAt ?? plan.trialEndsAt;
  const seePlans = openPlans && (
    <Button variant="secondary" size="sm" onClick={openPlans}>
      {sample({ en: "See plans", ko: "요금제 보기" })}
    </Button>
  );

  const failed = failedInvoice(invoices);
  const notices: Notice[] = [];
  if (failed) {
    const deadline = pastDueSentence(addDays(failed.issuedAt, rules.pastDue.graceDays), rules.pastDue.then);
    const method = paymentMethod?.kind === "card" ? cardName(paymentMethod.brand, paymentMethod.last4) : undefined;
    notices.push({
      id: "payment",
      tone: "danger",
      title: retry === "failed" ? retryFailedTitle() : paymentFailedTitle(money(failed.amount, code)),
      description: `${retry === "failed" ? retryFailedBody() : paymentFailedBody(failed.issuedAt, method)} ${deadline}`,
      actions: manage && (retryPayment || onUpdatePaymentMethod) && (
        <>
          {retryPayment && (
            <Button size="sm" disabled={retry === "running"} focusableWhenDisabled onClick={() => payAgain(failed)}>
              {retry === "running" ? retryingLabel() : retryLabel()}
            </Button>
          )}
          {onUpdatePaymentMethod && (
            <Button variant="secondary" size="sm" disabled={retry === "running"} focusableWhenDisabled onClick={onUpdatePaymentMethod}>
              {updateMethodLabel()}
            </Button>
          )}
        </>
      ),
    });
  }
  for (const m of usage) {
    if (usageState(m) === "over") notices.push({ id: `over-${m.id}`, tone: "warning", title: overTitle(m.label), description: usageSentence(m), actions: seePlans });
  }
  if (plan.trialEndsAt) {
    notices.push({ id: "trial", tone: "info", title: trialTitle(daysUntil(plan.trialEndsAt, now)), description: trialBody(plan.trialEndsAt, rules.trialThen), actions: seePlans });
  }
  if (plan.cancelsAt) {
    notices.push({
      id: "cancel",
      tone: "warning",
      title: cancelTitle(plan.name, plan.cancelsAt),
      description: cancelBody(rules.cancelThen),
      actions: manage && resumePlan && (
        <Button size="sm" disabled={resuming} focusableWhenDisabled onClick={resume}>
          {resuming ? resumingLabel() : resumeLabel(plan.name)}
        </Button>
      ),
    });
  }

  async function payAgain(invoice: Invoice) {
    if (!manage || !retryPayment || retry === "running") return;
    const request = revision.current;
    setRetry("running");
    try {
      await retryPayment(invoice.id);
      if (request !== revision.current) return;
      setInvoices((list) => list.map((i) => (i.id === invoice.id ? { ...i, status: "paid" } : i)));
      setRetry("idle");
      toast.add({ title: paymentRecoveredToast(money(invoice.amount, code)) });
    } catch {
      if (request !== revision.current) return;
      // Nothing was charged: the notice says so, and the invoice stays failed.
      setRetry("failed");
    }
  }

  async function resume() {
    if (!manage || !resumePlan || resuming) return;
    const request = revision.current;
    setFailure(null);
    setResuming(true);
    try {
      await resumePlan();
      if (request !== revision.current) return;
      setPlan((p) => ({ ...p, cancelsAt: undefined, next: p.next ?? (p.cancelsAt && p.price > 0 ? { at: p.cancelsAt, amount: p.price } : undefined) }));
      toast.add({ title: resumedToast(plan.name) });
    } catch {
      if (request !== revision.current) return;
      setFailure({ title: resumeFailedTitle(plan.name), description: tryAgain() });
    } finally {
      if (request === revision.current) setResuming(false);
    }
  }

  const change = async (option: PlanOption) => {
    if (!manage || !changePlan) return;
    const request = revision.current;
    await changePlan(option.id);
    if (request !== revision.current) return;
    const when = direction(plan, option) === "up" ? plans!.upgrade : plans!.downgrade;
    if (when === "next-period" && periodEnd) {
      setScheduled({ name: option.name, at: periodEnd });
      toast.add({ title: scheduledToast(option.name, periodEnd) });
    } else {
      setPlan((p) => ({ ...p, id: option.id, name: option.name, price: option.price, period: option.period, next: p.next && { ...p.next, amount: option.price } }));
      setScheduled(undefined);
      toast.add({ title: switchedToast(option.name) });
    }
    setChoosing(false);
  };

  const firstInvoice = plan.next?.at ?? plan.trialEndsAt;
  const empty = free
    ? {
        title: sample({ en: `Nothing to pay on ${plan.name}`, ko: `${plan.name} 요금제는 결제할 금액이 없어요` }),
        description: sample({
          en: "It's free, so there's no payment method and no invoice. On a paid plan, an invoice shows here every period.",
          ko: "무료라서 결제 수단도 청구서도 없어요. 유료 요금제로 바꾸면 기간마다 여기에 청구서가 쌓여요.",
        }),
        action: seePlans,
      }
    : {
        title: sample({ en: "No invoices yet", ko: "아직 청구서가 없어요" }),
        description: firstInvoice
          ? sample({ en: `The first one is issued on ${day(firstInvoice)}, and each one shows here.`, ko: `첫 청구서는 ${day(firstInvoice)}에 발행되고, 발행될 때마다 여기에 보여요.` })
          : sample({ en: "Each invoice shows here once it's issued.", ko: "청구서가 발행되면 여기에 보여요." }),
      };

  return (
    <PageShell scrollbarGutter="stable" width="lg" title={content.text.title} description={content.text.description}
      actions={status !== "error" && <Button variant="secondary" size="sm" disabled={status === "loading"} onClick={() => {
        const target = invoicesRef.current;
        if (!target) return;
        const action = target.querySelector<HTMLElement>('[data-record] button:not(:disabled), tbody button:not(:disabled)');
        (action ?? target).focus({ preventScroll: true });
        (action ?? target).scrollIntoView({ block: action ? "center" : "start" });
      }}>{sample({ en: "Jump to invoices", ko: "청구서 바로가기" })}</Button>}>
      {!manage && (
        <Alert tone="info">
          <AlertDescription className="break-keep">
            {sample({
              en: `You can see the plan, usage and invoices. To change the plan or how it's paid, ask ${can.ask}.`,
              ko: `요금제, 사용량, 청구서를 볼 수 있어요. 요금제나 결제 수단을 바꾸려면 ${can.ask}에게 요청해 주세요.`,
            })}
          </AlertDescription>
        </Alert>
      )}
      {status === "error" ? (
        <div className={errorFits}>
          <ListError
            title={sample({ en: "Couldn't load billing", ko: "결제 정보를 불러오지 못했어요" })}
            description={sample({
              en: "The connection to the server was lost. Check your network and try again.",
              ko: "서버와 연결이 끊겼어요. 네트워크를 확인하고 다시 시도해 주세요.",
            })}
            onRetry={onRetry}
          />
        </div>
      ) : status === "loading" ? (
        <BillingLoading
          measures={usage.length}
          terms={1 + [plan.next, plan.trialEndsAt, plan.cancelsAt, scheduled].filter(Boolean).length}
          changePlan={!!canChange}
          paymentMethod={!free && paymentMethod !== undefined}
          updateMethod={manage && !!onUpdatePaymentMethod}
          taxDetails={!free && content.taxDetails.length > 0}
          editTax={manage && !!onEditTaxDetails}
          status={sample({ en: "Loading billing", ko: "결제 정보를 불러오고 있어요" })}
        />
      ) : (
        <>
          <BillingNotice notices={notices} />
          {failure && (
            <Alert tone="danger" aria-labelledby={failureId}>
              <AlertTitle id={failureId}>{failure.title}</AlertTitle>
              <AlertDescription>{failure.description}</AlertDescription>
              <div className={`mt-xs ${actionRow}`}>
                <Button variant="ghost" size="sm" onClick={() => setFailure(null)}>
                  {sample({ en: "Dismiss", ko: "닫기" })}
                </Button>
              </div>
            </Alert>
          )}
          <CurrentPlan ref={planHeading} plan={plan} currency={currency} scheduled={scheduled} onChangePlan={choosing ? undefined : openPlans} />
          {choosing && canChange && (
            <PlanOptions ref={plansHeading} plans={plans} current={plan} currency={currency} periodEnd={periodEnd} change={change} onClose={() => setChoosing(false)} />
          )}
          <UsageMeters measures={usage} />
          {(!free && (paymentMethod || content.taxDetails.length > 0)) && (
            <div className="grid min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,23rem),1fr))] gap-lg border-y border-line-subtle py-lg">
              {paymentMethod && <PaymentMethod method={paymentMethod} onUpdate={manage ? onUpdatePaymentMethod : undefined} />}
              {/* The Korean example's part: its values come from sample({ en: [], ko: [...] }), so English has none. */}
              {content.taxDetails[0] && <TaxDetails details={content.taxDetails[0]} onEdit={manage ? onEditTaxDetails : undefined} />}
            </div>
          )}
          <div ref={invoicesRef} tabIndex={-1} className="min-w-0">
            <InvoiceTable
              invoices={invoices}
              currency={code}
              status={invoicesStatus}
              error={
                <div className={errorFits}>
                  <ListError
                    title={sample({ en: "Couldn't load the invoices", ko: "청구서를 불러오지 못했어요" })}
                    description={sample({ en: "The plan and usage above are up to date. Try loading the invoices again.", ko: "위의 요금제와 사용량은 최신이에요. 청구서를 다시 불러와 주세요." })}
                    onRetry={onRetryInvoices}
                  />
                </div>
              }
              empty={empty}
              onDownload={onDownloadInvoice}
              pageSize={invoicePageSize}
            />
          </div>
        </>
      )}
    </PageShell>
  );
}
