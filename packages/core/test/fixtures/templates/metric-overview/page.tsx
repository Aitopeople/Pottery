import { PageShell } from "@/components/ui/page-shell";
import { KpiStrip } from "./parts/KpiStrip";
import { TrendChart } from "./parts/TrendChart";

export default function MetricOverviewPage() {
  return (
    <PageShell title="Overview">
      <KpiStrip />
      <TrendChart />
    </PageShell>
  );
}
