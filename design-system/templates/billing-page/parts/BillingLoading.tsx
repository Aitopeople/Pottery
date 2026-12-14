import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { VStack } from "@/components/ui/stack";
import { sectionTitles } from "./words";

export interface BillingLoadingProps {
  /** How many usage measures the page shows, so the placeholder holds their place. */
  measures: number;
  /** Whether the page shows a payment method. */
  paymentMethod: boolean;
  /** What a screen reader hears while the page loads: "Loading billing". */
  status: string;
}

const Lines = ({ widths }: { widths: string[] }) => (
  <VStack gap="xs">
    {widths.map((w, i) => (
      <Skeleton key={i} className={`h-(--spacing-sm) ${w}`} />
    ))}
  </VStack>
);

/**
 * The page's sections in their own order and titles, each with Skeleton in its shape, while the subscription
 * loads. Nothing says "no invoices" or "0 used" before the answer is there. Screen readers hear one status for
 * the page.
 */
export function BillingLoading({ measures, paymentMethod, status }: BillingLoadingProps) {
  const titles = sectionTitles();
  return (
    <>
      <span role="status" aria-label={status} className="sr-only">
        {status}
      </span>
      <Card variant="filled" aria-busy="true">
        <CardHeader>
          <CardTitle headingLevel={2}>{titles.plan}</CardTitle>
          <Skeleton className="h-(--spacing-lg) w-1/3" />
        </CardHeader>
        <Lines widths={["w-1/2", "w-2/5"]} />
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
      {paymentMethod && (
        <Card variant="flat" aria-busy="true">
          <CardHeader>
            <CardTitle headingLevel={2}>{titles.paymentMethod}</CardTitle>
          </CardHeader>
          <Lines widths={["w-1/3", "w-1/4"]} />
        </Card>
      )}
      <Card variant="flat" aria-busy="true">
        <CardHeader>
          <CardTitle headingLevel={2}>{titles.invoices}</CardTitle>
        </CardHeader>
        <Lines widths={["w-full", "w-full", "w-full"]} />
      </Card>
    </>
  );
}
