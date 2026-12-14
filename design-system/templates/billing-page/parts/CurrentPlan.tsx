import { forwardRef } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { DescriptionItem, DescriptionList } from "@/components/ui/description-list";
import { sample } from "@/lib/sample";
import { actionRow } from "./BillingNotice";
import type { BillingContent } from "./types";
import { changePlanLabel, day, money, perPeriod, sectionTitles } from "./words";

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
  const titles = sectionTitles();
  const free = plan.price === 0;
  const price = free ? sample({ en: "Free", ko: "무료" }) : `${perPeriod(money(plan.price, currency.code), plan.period)} (${currency.tax})`;
  return (
    <Card variant="filled">
      <div className="flex flex-wrap items-start justify-between gap-sm">
        <CardHeader className="min-w-0">
          <CardTitle headingLevel={2} ref={ref} tabIndex={-1}>
            {titles.plan}
          </CardTitle>
          <p className="flex flex-wrap items-center gap-xs">
            <span className="text-heading-md font-semibold text-primary-fg break-keep wrap-break-word">{plan.name}</span>
            {plan.trialEndsAt && <Badge tone="info">{sample({ en: "Trial", ko: "체험 중" })}</Badge>}
            {plan.cancelsAt && <Badge tone="warning">{sample({ en: "Canceled", ko: "해지 예정" })}</Badge>}
          </p>
        </CardHeader>
        {onChangePlan && (
          <div className={actionRow}>
            <Button variant="secondary" size="sm" onClick={onChangePlan}>
              {changePlanLabel()}
            </Button>
          </div>
        )}
      </div>
      <DescriptionList>
        <DescriptionItem term={sample({ en: "Price", ko: "요금" })}>
          <span className="break-keep wrap-break-word">{price}</span>
        </DescriptionItem>
        {plan.next && (
          <DescriptionItem term={sample({ en: "Next payment", ko: "다음 결제" })}>
            {sample({ en: `${money(plan.next.amount, currency.code)} on ${day(plan.next.at)}`, ko: `${day(plan.next.at)}, ${money(plan.next.amount, currency.code)}` })}
          </DescriptionItem>
        )}
        {plan.trialEndsAt && <DescriptionItem term={sample({ en: "Trial ends", ko: "체험 종료" })}>{day(plan.trialEndsAt)}</DescriptionItem>}
        {plan.cancelsAt && (
          <DescriptionItem term={sample({ en: "Ends", ko: "종료" })}>
            {sample({ en: `${day(plan.cancelsAt)}, with nothing more charged`, ko: `${day(plan.cancelsAt)}, 더 결제되지 않아요` })}
          </DescriptionItem>
        )}
        {scheduled && (
          <DescriptionItem term={sample({ en: "Changes to", ko: "바뀔 요금제" })}>
            {sample({ en: `${scheduled.name} from ${day(scheduled.at)}`, ko: `${day(scheduled.at)}부터 ${scheduled.name}` })}
          </DescriptionItem>
        )}
      </DescriptionList>
    </Card>
  );
});
