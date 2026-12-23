import { forwardRef, useId, useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertDialog, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardGroup, CardHeader, CardTitle } from "@/components/ui/card";
import { useFormat } from "@/components/ui/pottery-provider";
import { josa } from "@/lib/format";
import { actionRow } from "./BillingNotice";
import { direction } from "./rules";
import type { BillingContent, PlanOption } from "./types";
import { changeFailedTitle, chooseLabel, day, perPeriod, sectionTitles, switchingLabel, switchLabel, switchTitle, tryAgain } from "./words";

export interface PlanOptionsProps {
  plans: NonNullable<BillingContent["plans"]>;
  current: BillingContent["plan"];
  currency: BillingContent["currency"];
  /** When this period ends: the day a change set for the next period starts. */
  periodEnd?: Date;
  /** Makes the change. Resolves once done (the page says so and closes the plans); rejects when it failed, and the plan stays. */
  change: (option: PlanOption) => Promise<void>;
  onClose: () => void;
}

/**
 * The plans to change to, two to four cards side by side: the name, the price, who it is for and what it
 * includes. The plan the workspace is on says so and has no button. Choosing one asks first, saying what
 * changes and when (now, or when this period ends), since a plan change moves money. Card details are never
 * asked for here: a plan that needs a payment method leads to the payment provider's screen.
 */
export const PlanOptions = forwardRef<HTMLHeadingElement, PlanOptionsProps>(function PlanOptions({ plans, current, currency, periodEnd, change, onClose }, ref) {
  const f = useFormat();
  const [target, setTarget] = useState<PlanOption | null>(null);
  // The last one asked about, so the words stay while the dialog closes.
  const [shown, setShown] = useState<PlanOption | null>(null);
  const [running, setRunning] = useState(false);
  const [failed, setFailed] = useState(false);
  const errorId = useId();
  const titleId = useId();

  const price = (p: { price: number; period: PlanOption["period"] }) =>
    p.price === 0 ? f.text({ en: "Free", ko: "무료" }) : perPeriod(f, f.money(p.price, currency.code), p.period);
  const ask = (option: PlanOption) => {
    setFailed(false);
    setShown(option);
    setTarget(option);
  };
  const confirm = async () => {
    if (!target) return;
    setRunning(true);
    setFailed(false);
    try {
      await change(target);
      setTarget(null);
    } catch {
      setFailed(true);
    } finally {
      setRunning(false);
    }
  };

  const when = shown && (direction(current, shown) === "up" ? plans.upgrade : plans.downgrade);
  const what = (option: PlanOption) => {
    const cost = option.price === 0 ? f.text({ en: "nothing is charged", ko: "더 결제되지 않아요" }) : null;
    if (when === "next-period")
      return f.text({
        en: `${option.name} starts ${periodEnd ? `on ${day(f, periodEnd)}, ` : ""}when this period ends. Until then you keep ${current.name}. From then on ${cost ?? `it's ${price(option)} (${currency.tax})`}.`,
        ko: `이번 기간이 끝나는 ${periodEnd ? `${day(f, periodEnd)}에 ` : "때 "}${option.name} 요금제가 시작돼요. 그때까지는 ${current.name} 요금제를 그대로 써요. 그 뒤로는 ${cost ?? `${josa(`${price(option)}(${currency.tax})`, "이/가")} 청구돼요`}.`,
      });
    return f.text({
      en: `${option.name} starts as soon as you switch. From then on ${cost ?? `it's ${price(option)} (${currency.tax})`}.`,
      ko: `바꾸는 즉시 ${option.name} 요금제가 시작돼요. 그때부터 ${cost ?? `${josa(`${price(option)}(${currency.tax})`, "이/가")} 청구돼요`}.`,
    });
  };

  return (
    // A section, not a Card: the plans are the cards, so a narrow screen loses only one level of padding.
    <section aria-labelledby={titleId} className="flex flex-col gap-md">
      <div className="flex flex-wrap items-start justify-between gap-sm">
        <h2 id={titleId} ref={ref} tabIndex={-1} className="text-heading-sm font-semibold text-fg outline-none">
          {sectionTitles(f).plans}
        </h2>
        <div className={actionRow}>
          <Button variant="ghost" size="sm" onClick={onClose}>
            {f.text({ en: "Close", ko: "닫기" })}
          </Button>
        </div>
      </div>
      <CardGroup role="list" align="compare" columns={plans.options.length === 2 ? 2 : plans.options.length === 4 ? 4 : 3}>
        {plans.options.map((option) => {
          const isCurrent = option.id === current.id;
          return (
            <Card key={option.id} role="listitem" aria-current={isCurrent ? "true" : undefined} variant="outlined">
              <CardHeader>
                <div className="flex min-w-0 flex-wrap items-center gap-xs self-start">
                  <CardTitle>{option.name}</CardTitle>
                  {isCurrent && <Badge tone="primary">{f.text({ en: "Current plan", ko: "지금 요금제" })}</Badge>}
                </div>
                <CardDescription className="break-keep"><strong className="text-fg tabular-nums">{price(option)}</strong></CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-sm">
                <p className="text-body-sm text-fg-subtle break-keep">{option.summary}</p>
                <ul className="flex list-disc flex-col gap-3xs ps-md text-body-sm text-fg break-keep">
                  {option.features.map((feature) => (
                    <li key={feature}>{feature}</li>
                  ))}
                </ul>
              </CardContent>
              {!isCurrent && (
                <CardFooter className={actionRow}>
                  <Button variant={direction(current, option) === "up" ? "primary" : "secondary"} size="sm" onClick={() => ask(option)}>
                    {chooseLabel(f, option.name)}
                  </Button>
                </CardFooter>
              )}
            </Card>
          );
        })}
      </CardGroup>
      <AlertDialog
        open={target !== null}
        onOpenChange={(open) => {
          // A change in flight finishes before the dialog can close.
          if (!open && !running) setTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogTitle>{shown ? switchTitle(f, shown.name) : ""}</AlertDialogTitle>
          <AlertDialogDescription className="break-keep">{shown ? what(shown) : ""}</AlertDialogDescription>
          {/* An alert, so the failure is read out while focus stays on the button that tries again. */}
          {failed && (
            <Alert tone="danger" aria-labelledby={errorId} className="mt-md flex-wrap wrap-anywhere">
              <AlertTitle id={errorId}>{changeFailedTitle(f, current.name)}</AlertTitle>
              <AlertDescription>{tryAgain(f)}</AlertDescription>
            </Alert>
          )}
          <AlertDialogFooter>
            <AlertDialogClose render={<Button variant="secondary" disabled={running} focusableWhenDisabled />}>{f.text({ en: "Go back", ko: "돌아가기" })}</AlertDialogClose>
            <Button disabled={running} focusableWhenDisabled onClick={confirm}>
              {running ? switchingLabel(f) : shown ? switchLabel(f, shown.name) : ""}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
});
