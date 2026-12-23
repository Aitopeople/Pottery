import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useFormat } from "@/components/ui/pottery-provider";
import { Skeleton } from "@/components/ui/skeleton";
import { VStack } from "@/components/ui/stack";
import { StatGroup } from "@/components/ui/stat";

/** The chart's height in both dashboard templates, so the placeholder holds exactly the chart's place. */
export const CHART_HEIGHT = 240;

export interface DashboardSkeletonProps {
  /** How many headline numbers the page shows; 0 when it shows none. */
  kpis?: number;
  /** Reserve a fourth line only for measures with a hint. Defaults to all for comparisons. */
  hints?: (string | boolean | undefined)[];
  /** Only labels already known before the response. No placeholder values are spoken. */
  labels?: string[];
  /** The pending heading stays the same when the plot switches to a disclosure. */
  title?: string;
  /** How many rows the detail table shows at first; 0 when there is no table. */
  rows?: number;
}

/**
 * The page's sections in their own size and shape while the figures load, so nothing jumps when they
 * arrive. They are siblings, like the sections they stand for, so PageShell spaces them the same way.
 * Screen readers hear one "loading" for the page instead of every block.
 */
export function DashboardSkeleton({ kpis = 0, rows = 0, hints, labels, title }: DashboardSkeletonProps) {
  const f = useFormat();
  const loading = f.text({ en: "Loading the figures…", ko: "숫자를 불러오고 있어요…" });
  return (
    <>
      {kpis > 0 && (
        <div className="rounded-lg bg-surface-subtle p-md md:p-lg">
          <StatGroup label={f.text({ en: "Headline numbers", ko: "주요 지표" })} aria-busy="true">
            {Array.from({ length: kpis }, (_, i) => (
              <div data-slot="stat" key={i} aria-hidden className="@container/metric">
                {labels?.[i] ? (
                  <span data-slot="stat-label" className="text-label-sm font-medium text-fg-subtle wrap-anywhere">{labels[i]}</span>
                ) : <Skeleton line="label-sm" className="w-1/2" />}
                <Skeleton line="numeric" className="w-3/4" />
                {/* The comparison label and delta usually wrap on a narrow single metric. */}
                <Skeleton line="label-sm" className="w-2/3 @max-[10rem]/metric:h-[2lh]" />
                {typeof hints?.[i] === "string" && hints[i] ? (
                  <span data-slot="stat-hint" className="text-label-sm text-fg-subtle wrap-anywhere">{hints[i]}</span>
                ) : (!hints || hints[i]) && <Skeleton line="label-sm" className="w-1/3" />}
              </div>
            ))}
          </StatGroup>
        </div>
      )}
      <Card variant="outlined" aria-busy="true">
        {/* Named as well as filled, so a flow can wait for it by role and name. */}
        <p role="status" aria-label={loading} className="sr-only">
          {loading}
        </p>
        <div className="@container flex min-w-0 flex-col gap-md">
          <CardHeader>
            {title ? <CardTitle headingLevel={2}>{title}</CardTitle> : <Skeleton line="section-title" className="w-1/3" />}
            <Skeleton line="body-sm" className="w-1/2 @max-[14rem]:h-[3lh]" />
            <Skeleton className="mt-xs hidden h-(--spacing-control-md) w-2/3 @max-[14rem]:block" />
          </CardHeader>
          <div className="grid gap-sm">
            <Skeleton className="@max-[14rem]:hidden" style={{ height: CHART_HEIGHT }} />
            <Skeleton className="h-(--spacing-lg) w-1/3 pointer-coarse:min-h-touch" />
          </div>
        </div>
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
