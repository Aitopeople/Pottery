import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { DescriptionItem, DescriptionList } from "@/components/ui/description-list";
import { Skeleton } from "@/components/ui/skeleton";
import { VStack } from "@/components/ui/stack";
import { useFormat } from "@/components/ui/pottery-provider";
import { sectionTitles } from "./words";

export interface BillingLoadingProps {
  /** How many usage measures the page shows, so the placeholder holds their place. */
  measures: number;
  /** Whether the page shows a payment method. */
  paymentMethod: boolean;
  taxDetails?: boolean;
  terms?: number;
  changePlan?: boolean;
  updateMethod?: boolean;
  editTax?: boolean;
  /** What a screen reader hears while the page loads: "Loading billing". */
  status: string;
}

// Match the responsive definition list without exposing old amounts while reloading.
function Fields({ count, lastFull = false }: { count: number; lastFull?: boolean }) {
  return (
    <DescriptionList aria-hidden>
      {Array.from({ length: count }, (_, index) => (
        <DescriptionItem key={index} span={lastFull && index === count - 1 ? "full" : "auto"}
          term={<Skeleton line="label-sm" className="w-1/3" />}>
          <div className="@container">
            <Skeleton line="body-sm" className="w-2/3 @max-[10rem]:h-[2lh]" />
          </div>
        </DescriptionItem>
      ))}
    </DescriptionList>
  );
}

function Action() {
  return <Skeleton className="h-(--spacing-control-sm) w-[6rem] max-w-full pointer-coarse:min-h-touch" />;
}

/**
 * The page's sections in their own order and titles, each with Skeleton in its shape, while the subscription
 * loads. Nothing says "no invoices" or "0 used" before the answer is there. Screen readers hear one status for
 * the page.
 */
export function BillingLoading({ measures, paymentMethod, status, terms = 2, taxDetails, changePlan, updateMethod, editTax }: BillingLoadingProps) {
  const f = useFormat();
  const titles = sectionTitles(f);
  return (
    <>
      <span role="status" aria-label={status} className="sr-only">
        {status}
      </span>
      <Card variant="filled" aria-busy="true">
        <div className="flex flex-wrap items-start justify-between gap-sm">
          <CardHeader className="min-w-0">
            <CardTitle headingLevel={2}>{titles.plan}</CardTitle>
            <Skeleton line="numeric" className="w-[6rem] max-w-full" />
          </CardHeader>
          {changePlan && <Action />}
        </div>
        <Fields count={terms} />
      </Card>
      <Card variant="flat" aria-busy="true">
        <CardHeader>
          <CardTitle headingLevel={2}>{titles.usage}</CardTitle>
        </CardHeader>
        <div className="grid grid-cols-1 gap-lg md:grid-cols-2">
          {Array.from({ length: measures }, (_, i) => (
            <VStack key={i} gap="xs">
              <Skeleton className="h-(--spacing-sm) w-2/3" />
              <Skeleton className="h-[0.5rem] w-full" />
              <Skeleton className="h-(--spacing-sm) w-1/2" />
            </VStack>
          ))}
        </div>
      </Card>
      {(paymentMethod || taxDetails) && (
        <div className="grid min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,23rem),1fr))] gap-lg border-y border-line-subtle py-lg">
          {paymentMethod && (
            <Card variant="flat" aria-busy="true">
              <div className="flex flex-wrap items-start justify-between gap-sm">
                <CardHeader className="min-w-0">
                  <CardTitle headingLevel={2}>{titles.paymentMethod}</CardTitle>
                  <Skeleton line="body-md" className="w-[12rem] max-w-full" />
                  <Skeleton line="body-sm" className="w-2/3" />
                </CardHeader>
                {updateMethod && <Action />}
              </div>
            </Card>
          )}
          {taxDetails && (
            <Card variant="flat" aria-busy="true">
              <div className="flex flex-wrap items-start justify-between gap-sm">
                <CardHeader className="min-w-0">
                  <CardTitle headingLevel={2}>{titles.taxDetails}</CardTitle>
                </CardHeader>
                {editTax && <Action />}
              </div>
              <Fields count={3} lastFull />
            </Card>
          )}
        </div>
      )}
      <Card variant="flat" aria-busy="true">
        <CardHeader>
          <CardTitle headingLevel={2}>{titles.invoices}</CardTitle>
        </CardHeader>
        <VStack gap="xs">
          {[0, 1, 2].map((i) => <Skeleton key={i} line="body-sm" className="w-full" />)}
        </VStack>
      </Card>
    </>
  );
}
