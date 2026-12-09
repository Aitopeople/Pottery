import { Stat, StatGroup } from "@/components/ui/stat";
import { sample } from "@/lib/sample";

export default { title: "Data display/Stat", component: Stat };

// Korean built-in text; English uses the component's defaults.
const labels = () => sample({ en: undefined, ko: { noChange: "이전과 같음", vsPrevious: "이전 대비", missing: "값 없음" } });
const thisMonth = () => sample({ en: "This month", ko: "이번 달" });

/** A strip for this month: money up, a rate down (good), a count unchanged, one value missing. */
export const Default = {
  render: () => (
    <StatGroup label={thisMonth()}>
      <Stat label={sample({ en: "Revenue", ko: "매출" })} value={48200000} format="currency" previous={44600000} labels={labels()} />
      <Stat label={sample({ en: "Refund rate", ko: "환불률" })} value={2.4} format="percent" previous={2.9} goodWhen="down" hint={sample({ en: "Of paid orders", ko: "결제된 주문 중" })} labels={labels()} />
      <Stat label={sample({ en: "Orders", ko: "주문" })} value={1204} previous={1204} labels={labels()} />
      <Stat label={sample({ en: "Visitors", ko: "방문자" })} value={null} previous={18240} labels={labels()} />
    </StatGroup>
  ),
};

/** The four formats side by side, plus `currency="USD"`. */
export const Formats = {
  render: () => (
    <StatGroup label={sample({ en: "Formats", ko: "형식" })}>
      <Stat label={sample({ en: "Orders (number)", ko: "주문 (number)" })} value={1204} labels={labels()} />
      <Stat label={sample({ en: "Page views (compact)", ko: "페이지 조회 (compact)" })} value={1283400} format="compact" labels={labels()} />
      <Stat label={sample({ en: "Revenue (currency)", ko: "매출 (currency)" })} value={48200000} format="currency" labels={labels()} />
      <Stat label={sample({ en: "Overseas revenue (USD)", ko: "해외 매출 (USD)" })} value={36120.5} format="currency" currency="USD" labels={labels()} />
      <Stat label={sample({ en: "Conversion (percent)", ko: "전환율 (percent)" })} value={3.27} format="percent" labels={labels()} />
    </StatGroup>
  ),
};

/** `value={null}`: a dash on screen, "No data" for screen readers; no change is shown. */
export const Missing = {
  render: () => (
    <StatGroup label={thisMonth()}>
      <Stat label={sample({ en: "Visitors", ko: "방문자" })} value={null} previous={18240} hint={sample({ en: "Analytics not connected", ko: "분석 도구가 연결되지 않았다" })} labels={labels()} />
    </StatGroup>
  ),
};

/** No `previous`: the number alone, no change line. */
export const NoPrevious = {
  render: () => (
    <StatGroup label={thisMonth()}>
      <Stat label={sample({ en: "Revenue", ko: "매출" })} value={48200000} format="currency" hint={sample({ en: "First month on record", ko: "기록이 시작된 첫 달" })} labels={labels()} />
    </StatGroup>
  ),
};

/** `goodWhen="down"`: a fall is good news (success tone), a rise bad news (danger tone). */
export const GoodWhenDown = {
  render: () => (
    <StatGroup label={thisMonth()}>
      <Stat label={sample({ en: "Refund rate", ko: "환불률" })} value={2.4} format="percent" previous={2.9} goodWhen="down" labels={labels()} />
      <Stat label={sample({ en: "Late shipments", ko: "배송 지연" })} value={31} previous={18} goodWhen="down" labels={labels()} />
    </StatGroup>
  ),
};

/** `goodWhen="neutral"`: the change is written with its sign but in the subtle tone either way. */
export const GoodWhenNeutral = {
  render: () => (
    <StatGroup label={thisMonth()}>
      <Stat label={sample({ en: "Average basket", ko: "평균 주문 금액" })} value={52300} format="currency" previous={54100} goodWhen="neutral" labels={labels()} />
      <Stat label={sample({ en: "Products listed", ko: "등록 상품" })} value={318} previous={296} goodWhen="neutral" labels={labels()} />
    </StatGroup>
  ),
};

/** Same value as before, or a difference the format rounds to zero: "No change", in the subtle tone. */
export const NoChange = {
  render: () => (
    <StatGroup label={thisMonth()}>
      <Stat label={sample({ en: "Orders", ko: "주문" })} value={1204} previous={1204} labels={labels()} />
      <Stat label={sample({ en: "Refund rate", ko: "환불률" })} value={2.41} format="percent" previous={2.38} goodWhen="down" labels={labels()} />
    </StatGroup>
  ),
};

/** Large numbers: in full they wrap rather than overflow; `compact` keeps them short. */
export const LargeNumber = {
  render: () => (
    <StatGroup label={sample({ en: "This year", ko: "올해" })}>
      <Stat label={sample({ en: "Gross merchandise value", ko: "총 거래액" })} value={128473920500} format="currency" previous={97310440000} labels={labels()} />
      <Stat label={sample({ en: "Gross merchandise value", ko: "총 거래액" })} value={128473920500} format="compact" previous={97310440000} labels={labels()} />
      <Stat label={sample({ en: "Page views", ko: "페이지 조회" })} value={9876543210} previous={9123456789} labels={labels()} />
    </StatGroup>
  ),
};
