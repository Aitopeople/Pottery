import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { sample } from "@/lib/sample";
import { actionRow } from "./BillingNotice";
import type { PaymentMethodSummary } from "./types";
import { sectionTitles, updateMethodLabel } from "./words";

export interface PaymentMethodProps {
  method: PaymentMethodSummary;
  /** Leads to the payment provider's own screen. Without it (no right to change) there is no button. */
  onUpdate?: () => void;
}

/**
 * How the plan is paid, as a summary: a card by its brand, last four digits and expiry, or a contract paid
 * against invoices. Changing it is the payment provider's own screen; this page never shows or takes card
 * details.
 */
export function PaymentMethod({ method, onUpdate }: PaymentMethodProps) {
  return (
    <Card variant="flat">
      <div className="flex flex-wrap items-start justify-between gap-sm">
        <CardHeader className="min-w-0">
          <CardTitle headingLevel={2}>{sectionTitles().paymentMethod}</CardTitle>
          {method.kind === "card" ? (
            <>
              <p className="text-body-md font-medium text-fg break-keep">{sample({ en: `${method.brand} ending ${method.last4}`, ko: `${method.brand} 끝자리 ${method.last4}` })}</p>
              <p className="text-body-sm text-fg-subtle break-keep">{sample({ en: `${method.label} · Expires ${method.expires}`, ko: `${method.label} · 유효기간 ${method.expires}` })}</p>
            </>
          ) : (
            <>
              <p className="text-body-md font-medium text-fg break-keep">{method.label}</p>
              <p className="text-body-sm text-fg-subtle break-keep">{method.detail}</p>
            </>
          )}
        </CardHeader>
        {onUpdate && (
          <div className={actionRow}>
            <Button variant="secondary" size="sm" onClick={onUpdate}>
              {updateMethodLabel()}
            </Button>
          </div>
        )}
      </div>
    </Card>
  );
}
