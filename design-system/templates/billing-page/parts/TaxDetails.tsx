import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { DescriptionItem, DescriptionList } from "@/components/ui/description-list";
import { useFormat } from "@/components/ui/pottery-provider";
import { actionRow } from "./BillingNotice";
import type { TaxDetailsValue } from "./types";
import { sectionTitles } from "./words";

export interface TaxDetailsProps {
  details: TaxDetailsValue;
  /** Leads to where the details are changed. Without it (no right to change) there is no button. */
  onEdit?: () => void;
}

/**
 * Where tax invoices go: the business number, the company and the address that receives them, read only, with
 * the way to change them. The Korean example's part: its values come from `f.text({ en: [], ko: [...] })`, so
 * the English page has none. What a tax invoice must say is the product's and the law's, not this part's.
 */
export function TaxDetails({ details, onEdit }: TaxDetailsProps) {
  const f = useFormat();
  const title = sectionTitles(f).taxDetails;
  return (
    <Card variant="flat" data-part="tax-details">
      <div className="flex flex-wrap items-start justify-between gap-sm">
        <CardHeader className="min-w-0">
          <CardTitle headingLevel={2}>{title}</CardTitle>
        </CardHeader>
        {onEdit && (
          <div className={actionRow}>
            <Button variant="secondary" size="sm" aria-label={f.text({ en: `Edit ${title}`, ko: `${title} 수정` })} onClick={onEdit}>
              {f.text({ en: "Edit", ko: "수정" })}
            </Button>
          </div>
        )}
      </div>
      <DescriptionList>
        <DescriptionItem term={f.text({ en: "Business registration number", ko: "사업자등록번호" })}>
          <span className="tabular-nums">{details.businessNumber}</span>
        </DescriptionItem>
        <DescriptionItem term={f.text({ en: "Company", ko: "상호" })}>
          <span className="break-keep wrap-break-word">{details.company}</span>
        </DescriptionItem>
        <DescriptionItem term={f.text({ en: "Sent to", ko: "받는 이메일" })} span="full">
          <span className="wrap-anywhere">{details.email}</span>
        </DescriptionItem>
      </DescriptionList>
    </Card>
  );
}
