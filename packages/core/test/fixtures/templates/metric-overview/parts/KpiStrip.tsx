import { Stat, StatGroup } from "@/components/ui/stat";

export function KpiStrip() {
  return (
    <StatGroup label="This month">
      <Stat label="Revenue" value={48200000} format="currency" previous={44600000} goodWhen="up" />
    </StatGroup>
  );
}
