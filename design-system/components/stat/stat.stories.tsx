import { Stat, StatGroup } from "@/components/ui/stat";
import { sample } from "@/lib/sample";

export default { title: "Data display/Stat", component: Stat };

const labels = sample({ en: undefined, ko: { noChange: "변화 없음", vsPrevious: "이전 대비" } });

export const Default = {
  render: () => (
    <StatGroup label={sample({ en: "This month", ko: "이번 달" })}>
      <Stat label={sample({ en: "Revenue", ko: "매출" })} value={48200000} format="currency" previous={44600000} labels={labels} />
      <Stat label={sample({ en: "Refund rate", ko: "환불률" })} value={2.4} format="percent" previous={2.9} goodWhen="down" labels={labels} />
      <Stat label={sample({ en: "Orders", ko: "주문" })} value={1204} previous={1204} labels={labels} />
      <Stat label={sample({ en: "Visitors", ko: "방문자" })} value={null} labels={labels} />
    </StatGroup>
  ),
};
