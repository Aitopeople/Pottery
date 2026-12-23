import { forwardRef } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { DescriptionItem, DescriptionList } from "@/components/ui/description-list";
import { useFormat } from "@/components/ui/pottery-provider";
import { actionRow } from "./BillingNotice";
import type { BillingContent } from "./types";
import { changePlanLabel, day, perPeriod, sectionTitles } from "./words";

export interface CurrentPlanProps {
  plan: BillingContent["plan"];
  currency: BillingContent["currency"];
  /** A change set for the next period: the plan's name and when it starts. */
  scheduled?: { name: string; at: Date };
  /** Opens the plans. Without it (no plans, no right to change) there is no button. */
  onChangePlan?: () => void;
}

/**
 * The first clause of the question: which plan, what it costs and how often (tax as the content writes it),
 * and what happens next: the next payment, the end of a trial, or the day a canceled plan stops. The way to
 * another plan is here, since this is where people look for it.
 */
export const CurrentPlan = forwardRef<HTMLHeadingElement, CurrentPlanProps>(function CurrentPlan({ plan, currency, scheduled, onChangePlan }, ref) {
  const f = useFormat();
  const titles = sectionTitles(f);
  const free = plan.price === 0;
  const price = free ? f.text({ en: "Free", ko: "무료" }) : `${perPeriod(f, f.money(plan.price, currency.code), plan.period)} (${currency.tax})`;
  return (
    <Card variant="filled">
      <div className="flex flex-wrap items-start justify-between gap-sm">
        <CardHeader className="min-w-0">
          <CardTitle headingLevel={2} ref={ref} tabIndex={-1}>
            {titles.plan}
          </CardTitle>
          <p className="flex flex-wrap items-center gap-xs">
            <span className="text-heading-md font-semibold text-primary-fg break-keep wrap-break-word">{plan.name}</span>
            {plan.trialEndsAt && <Badge tone="info">{f.text({ en: "Trial", ko: "체험 중" })}</Badge>}
            {plan.cancelsAt && <Badge tone="warning">{f.text({ en: "Canceled", ko: "해지 예정" })}</Badge>}
          </p>
        </CardHeader>
        {onChangePlan && (
          <div className={actionRow}>
            <Button variant="secondary" size="sm" onClick={onChangePlan}>
              {changePlanLabel(f)}
            </Button>
          </div>
        )}
      </div>
      <DescriptionList>
        <DescriptionItem term={f.text({ en: "Price", ko: "요금" })}>
          <span className="break-keep wrap-break-word">{price}</span>
        </DescriptionItem>
        {plan.next && (
          <DescriptionItem term={f.text({ en: "Next payment", ko: "다음 결제" })}>
            {f.text({ en: `${f.money(plan.next.amount, currency.code)} on ${day(f, plan.next.at)}`, ko: `${day(f, plan.next.at)}, ${f.money(plan.next.amount, currency.code)}` })}
          </DescriptionItem>
        )}
        {plan.trialEndsAt && <DescriptionItem term={f.text({ en: "Trial ends", ko: "체험 종료" })}>{day(f, plan.trialEndsAt)}</DescriptionItem>}
        {plan.cancelsAt && (
          <DescriptionItem term={f.text({ en: "Ends", ko: "종료" })}>
            {f.text({ en: `${day(f, plan.cancelsAt)}, with nothing more charged`, ko: `${day(f, plan.cancelsAt)}, 더 결제되지 않아요` })}
          </DescriptionItem>
        )}
        {scheduled && (
          <DescriptionItem term={f.text({ en: "Changes to", ko: "바뀔 요금제" })}>
            {f.text({ en: `${scheduled.name} from ${day(f, scheduled.at)}`, ko: `${day(f, scheduled.at)}부터 ${scheduled.name}` })}
          </DescriptionItem>
        )}
      </DescriptionList>
    </Card>
  );
});
