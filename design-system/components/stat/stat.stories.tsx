import { formatStatValue, Stat, StatGroup, type StatProps } from "@/components/ui/stat";
import { sample } from "@/lib/sample";

export default { title: "Data display/Stat", component: Stat };

// Korean built-in text; English uses the component's defaults.
const labels = () => sample({ en: undefined, ko: { noChange: "이전과 같음", vsPrevious: "이전 대비", missing: "값 없음" } });
const thisMonth = () => sample({ en: "This month", ko: "이번 달" });

/** A strip for this month: money up, a rate down (good), a count unchanged, one value missing. */
export const Default = {
  tags: ["reflow"],
  args: { label: sample({ en: "Budget", ko: "예산" }), value: 48200000, previous: 44600000, format: "currency", goodWhen: "up" },
  argTypes: { format: { options: ["currency", "compact", "number", "percent"] }, goodWhen: { options: ["up", "down", "neutral"] } },
  render: (args: StatProps) => (
    <StatGroup label={thisMonth()}>
      <Stat {...args} labels={labels()} />
      <Stat label={sample({ en: "Error rate", ko: "오류율" })} value={2.4} format="percent" previous={2.9} goodWhen="down" hint={sample({ en: "All requests", ko: "전체 요청 기준" })} labels={labels()} />
      <Stat label={sample({ en: "Active users", ko: "활성 사용자" })} value={1204} previous={1204} labels={labels()} />
      <Stat label={sample({ en: "Visitors", ko: "방문자" })} value={null} previous={18240} labels={labels()} />
    </StatGroup>
  ),
};

/** The four formats side by side, plus `currency="USD"`. */
export const Formats = {
  tags: ["reflow"],
  render: () => (
    <StatGroup label={sample({ en: "Formats", ko: "형식" })}>
      <Stat label={sample({ en: "Active users (number)", ko: "활성 사용자 (number)" })} value={1204} labels={labels()} />
      <Stat label={sample({ en: "Page views (compact)", ko: "페이지 조회 (compact)" })} value={1283400} format="compact" labels={labels()} />
      <Stat label={sample({ en: "Budget (currency)", ko: "예산 (currency)" })} value={48200000} format="currency" labels={labels()} />
      <Stat label={sample({ en: "Project budget (USD)", ko: "프로젝트 예산 (USD)" })} value={36120.5} format="currency" currency="USD" labels={labels()} />
      <Stat label={sample({ en: "Bounce rate (percent)", ko: "이탈률 (percent)" })} value={3.27} format="percent" labels={labels()} />
    </StatGroup>
  ),
};

/** `value={null}`: a dash on screen, "No data" for screen readers; no change is shown. */
export const Missing = {
  render: () => (
    <StatGroup label={thisMonth()}>
      <Stat label={sample({ en: "Visitors", ko: "방문자" })} value={null} previous={18240} hint={sample({ en: "Analytics not connected", ko: "분석 도구가 연결되지 않았어요" })} labels={labels()} />
    </StatGroup>
  ),
};

export const CustomUnit = {
  tags: ["reflow"],
  render: () => (
    <Stat
      label={sample({ en: "Median response time", ko: "응답 시간 중앙값" })}
      value={184.5}
      previous={206}
      format={(value, locale) => `${formatStatValue(value, "number", { locale })} ms`}
      goodWhen="down"
      labels={{ ...labels(), vsPrevious: sample({ en: "vs last week", ko: "지난주 대비" }) }}
    />
  ),
};

/** No `previous`: the number alone, no change line. */
export const NoPrevious = {
  render: () => (
    <StatGroup label={thisMonth()}>
      <Stat label={sample({ en: "Budget", ko: "예산" })} value={48200000} format="currency" hint={sample({ en: "First month on record", ko: "기록이 시작된 첫 달" })} labels={labels()} />
    </StatGroup>
  ),
};

/** `goodWhen="down"`: a fall is good news (success tone), a rise bad news (danger tone). */
export const GoodWhenDown = {
  render: () => (
    <StatGroup label={thisMonth()}>
      <Stat label={sample({ en: "Error rate", ko: "오류율" })} value={2.4} format="percent" previous={2.9} goodWhen="down" labels={labels()} />
      <Stat label={sample({ en: "Failed uploads", ko: "업로드 실패" })} value={31} previous={18} goodWhen="down" labels={labels()} />
    </StatGroup>
  ),
};

/** `goodWhen="neutral"`: the change is written with its sign but in the subtle tone either way. */
export const GoodWhenNeutral = {
  render: () => (
    <StatGroup label={thisMonth()}>
      <Stat label={sample({ en: "Monthly costs", ko: "월간 운영비" })} value={52300} format="currency" previous={54100} goodWhen="neutral" labels={labels()} />
      <Stat label={sample({ en: "Projects", ko: "프로젝트" })} value={318} previous={296} goodWhen="neutral" labels={labels()} />
    </StatGroup>
  ),
};

/** Same value as before, or a difference the format rounds to zero: "No change", in the subtle tone. */
export const NoChange = {
  render: () => (
    <StatGroup label={thisMonth()}>
      <Stat label={sample({ en: "Active users", ko: "활성 사용자" })} value={1204} previous={1204} labels={labels()} />
      <Stat label={sample({ en: "Error rate", ko: "오류율" })} value={2.41} format="percent" previous={2.38} goodWhen="down" labels={labels()} />
    </StatGroup>
  ),
};

/** Large numbers: in full they wrap rather than overflow; `compact` keeps them short. */
export const LargeNumber = {
  tags: ["reflow", "density-aware"],
  render: () => (
    <StatGroup label={sample({ en: "This year", ko: "올해" })}>
      <Stat label={sample({ en: "Annual budget", ko: "연간 예산" })} value={128473920500} format="currency" previous={97310440000} labels={labels()} />
      <Stat label={sample({ en: "Annual budget", ko: "연간 예산" })} value={128473920500} format="compact" previous={97310440000} labels={labels()} />
      <Stat label={sample({ en: "Page views", ko: "페이지 조회" })} value={9876543210} previous={9123456789} labels={labels()} />
    </StatGroup>
  ),
};

export const DifferentLabels = {
  tags: ["reflow", "narrow", "density-aware"],
  render: () => (
    <StatGroup align="compare" label={thisMonth()} className="max-w-[44rem]">
      <Stat label={sample({ en: "Visitors", ko: "방문자" })} value={274} previous={216} labels={labels()} />
      <Stat label={sample({ en: "Visitors to our archive and studio in the last month", ko: "지난 한 달 동안 온라인 아카이브와 오프라인 작업실을 방문한 사람" })}
        value={124} previous={92} hint={thisMonth()} labels={labels()} />
      <Stat label={sample({ en: "Returns", ko: "반품" })} value={3} hint={thisMonth()} labels={labels()} />
    </StatGroup>
  ),
};

export const NegativeAndMissing = {
  tags: ["reflow", "density-aware"],
  render: () => (
    <StatGroup label={thisMonth()}>
      <Stat label={sample({ en: "Budget adjustment", ko: "이번달프로젝트예산조정내역" })} value={-1_234_567_890}
        format="currency" hint="ADJ-202612-SEOUL-ONLINE-2612" labels={labels()} />
      <Stat label={sample({ en: "Fees", ko: "수수료" })} value={0} format="currency" labels={labels()} />
      <Stat label={sample({ en: "Next settlement", ko: "다음 정산 예정액" })} value={null} labels={labels()} />
    </StatGroup>
  ),
};

export const ResponsiveComparison = {
  tags: ["reflow"],
  render: () => (
    <StatGroup label={thisMonth()} align="compare" gridClassName="grid-cols-1 md:grid-cols-2 gap-xs lg:gap-y-xl">
      <Stat label={sample({ en: "Started", ko: "시작" })} value={86} textAlign="center" />
      <Stat label={sample({ en: "Finished", ko: "완료" })} value={62} textAlign="end" />
      <Stat label={sample({ en: "Waiting", ko: "대기" })} value={16} textAlign="center" />
      <Stat label={sample({ en: "In progress", ko: "진행 중" })} value={8} textAlign="end" />
    </StatGroup>
  ),
};

export const InlineValue = {
  render: () => <Stat className="flex-row flex-wrap items-baseline justify-between gap-xs"
    label={sample({ en: "Visitors", ko: "방문자" })} value={274} />,
};
