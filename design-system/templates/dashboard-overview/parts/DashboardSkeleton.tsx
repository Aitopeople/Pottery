import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { VStack } from "@/components/ui/stack";
import { StatGroup } from "@/components/ui/stat";
import { sample } from "@/lib/sample";

/** The chart's height in both dashboard templates, so the placeholder holds exactly the chart's place. */
export const CHART_HEIGHT = 240;

export interface DashboardSkeletonProps {
  /** How many headline numbers the page shows; 0 when it shows none. */
  kpis?: number;
  /** How many rows the detail table shows at first; 0 when there is no table. */
  rows?: number;
}

/**
 * The page's sections in their own size and shape while the figures load, so nothing jumps when they
 * arrive. They are siblings, like the sections they stand for, so PageShell spaces them the same way.
 * Screen readers hear one "loading" for the page instead of every block.
 */
export function DashboardSkeleton({ kpis = 0, rows = 0 }: DashboardSkeletonProps) {
  const loading = sample({ en: "Loading the figures…", ko: "숫자를 불러오고 있어요…" });
  return (
    <>
      {kpis > 0 && (
        <StatGroup label={sample({ en: "Headline numbers", ko: "주요 지표" })} aria-busy="true">
          {Array.from({ length: kpis }, (_, i) => (
            <VStack key={i} gap="xs">
              <Skeleton className="h-(--spacing-sm) w-1/2" />
              <Skeleton className="h-(--spacing-xl) w-3/4" />
              <Skeleton className="h-(--spacing-sm) w-2/3" />
            </VStack>
          ))}
        </StatGroup>
      )}
      <Card variant="flat" aria-busy="true">
        {/* Named as well as filled, so a flow can wait for it by role and name. */}
        <p role="status" aria-label={loading} className="sr-only">
          {loading}
        </p>
        <CardHeader>
          <Skeleton className="h-(--spacing-md) w-1/3" />
          <Skeleton className="h-(--spacing-sm) w-1/2" />
        </CardHeader>
        <Skeleton style={{ height: CHART_HEIGHT }} />
      </Card>
      {rows > 0 && (
        <Card variant="flat" aria-busy="true">
          <CardHeader>
            <Skeleton className="h-(--spacing-md) w-1/4" />
          </CardHeader>
          <CardContent>
            <VStack gap="sm">
              {Array.from({ length: rows }, (_, i) => (
                <Skeleton key={i} className="h-(--spacing-lg) w-full" />
              ))}
            </VStack>
          </CardContent>
        </Card>
      )}
    </>
  );
}
