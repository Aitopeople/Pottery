import { Button } from "@/components/ui/button";
import { Card, CardGroup, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, type CardProps } from "@/components/ui/card";
import { sample } from "@/lib/sample";

export default { title: "Data Display/Card", component: Card };

export const Default = {
  render: ({ variant }: CardProps) => (
    <Card variant={variant} className="max-w-[22rem]">
      <CardHeader>
        <CardTitle>{sample({ en: "Today's visitors", ko: "오늘 방문자 수" })}</CardTitle>
        <CardDescription>{sample({ en: "As of Dec 7, 9:00 AM", ko: "12월 7일 09시 기준" })}</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-display-md font-semibold">{sample({ en: "23", ko: "23명" })}</p>
      </CardContent>
      <CardFooter>
        <Button variant="secondary" size="sm">
          {sample({ en: "View analytics", ko: "통계 보기" })}
        </Button>
      </CardFooter>
    </Card>
  ),
};

export const Flat = { ...Default, tags: ["reflow"], args: { variant: "flat" as const } };
export const Filled = { ...Default, tags: ["reflow"], args: { variant: "filled" as const } };
export const Outlined = { ...Default, tags: ["reflow"], args: { variant: "outlined" as const } };
export const Elevated = {
  tags: ["reflow"],
  render: () => (
    <Card variant="elevated" className="max-w-(--container-sm)">
      <CardHeader>
        <CardDescription>{sample({ en: "Moving to In progress", ko: "진행 중 단계로 이동 중" })}</CardDescription>
        <CardTitle>{sample({ en: "Prepare clay for the morning session", ko: "오전 체험용 점토 소분하기" })}</CardTitle>
      </CardHeader>
      <CardContent>ST-31</CardContent>
    </Card>
  ),
};

const metricTitles = () => [
  sample({ en: "Visitors today", ko: "오늘 방문자 수" }),
  sample({ en: "Customers who visited our online store and studio this month", ko: "한 달 동안 온라인 스토어와 오프라인 공방을 방문한 고객 수" }),
];
const actionLabel = (title: string) => sample({ en: "View analytics for " + title, ko: title + " 통계 보기" });

function Metrics({ align = "compare" }: { align?: "compare" | "independent" | "footer" }) {
  const titles = metricTitles();
  return (
    <CardGroup columns={2} align={align} className="max-w-[42rem]">
      {titles.map(title => (
        <Card variant="outlined" key={title}>
          <CardHeader>
            <CardTitle>{title}</CardTitle>
            <CardDescription>{sample({ en: "As of Dec 7, 9 AM", ko: "12월 7일 09시 기준" })}</CardDescription>
          </CardHeader>
          <CardContent><p className="text-display-md font-semibold">{sample({ en: "23", ko: "23명" })}</p></CardContent>
          <CardFooter>
            <Button size="sm" variant="secondary" aria-label={actionLabel(title)}>
              {sample({ en: "View analytics", ko: "통계 보기" })}
            </Button>
          </CardFooter>
        </Card>
      ))}
    </CardGroup>
  );
}

export const Comparison = {
  tags: ["reflow", "narrow", "density-aware"],
  render: () => <Metrics />,
  keyboardFlow: () => metricTitles().flatMap(title => [
    { press: "Tab" }, { expectFocus: { role: "button", name: actionLabel(title) } },
  ]),
};
export const Independent = { render: () => <Metrics align="independent" /> };
export const FooterAligned = { render: () => <Metrics align="footer" /> };

/** Long unbroken names, optional slots and rows of different heights. No empty spacer nodes. */
export const Stress = {
  tags: ["reflow", "narrow", "density-aware"],
  render: () => {
    const titles = sample({
      en: ["Visits", "Visits across online and local spaces this month", "New", "Returning"],
      ko: ["방문", "온라인스토어와오프라인공방에서측정한이번달전체방문횟수", "신규", "재방문"],
    });
    const actions = sample({ en: ["View", "View activity and history"], ko: ["보기", "전체 활동과 과거 기록 보기"] });
    const values = ["1,234,567,890", "2,345,678,901", "0", "28"];
    return (
      <CardGroup columns={2} align="compare" className="max-w-[42rem]">
        {titles.map((title, i) => (
          <Card key={title} variant="filled">
            <CardHeader>
              <CardTitle>{title}</CardTitle>
              {i === 0 && <CardDescription>{sample({ en: "Last 30 days", ko: "최근 30일 기준" })}</CardDescription>}
            </CardHeader>
            <CardContent><p className="text-display-md font-semibold tabular-nums">{values[i]}</p></CardContent>
            {i < 2 && <CardFooter>
              <Button variant="secondary" size="sm" aria-label={actions[i] + " · " + title}>
                {actions[i]}
              </Button>
            </CardFooter>}
          </Card>
        ))}
      </CardGroup>
    );
  },
};

export const PanelHeight = {
  args: { heightMode: "content" },
  argTypes: { heightMode: { options: ["content", "stretch"] } },
  render: ({ heightMode }: CardProps) => (
    <div className="grid grid-cols-1 items-stretch gap-md md:grid-cols-2">
      <Card heightMode={heightMode}>
        <CardTitle>{sample({ en: "Short summary", ko: "짧은 요약" })}</CardTitle>
      </Card>
      <Card>
        <CardTitle>{sample({ en: "Next actions", ko: "다음 작업" })}</CardTitle>
        <CardDescription>{sample({ en: "Review the updated entries and choose the changes to keep.", ko: "바뀐 항목을 검토하고 유지할 내용을 선택하세요." })}</CardDescription>
        <Button>{sample({ en: "Review changes", ko: "변경 검토" })}</Button>
      </Card>
    </div>
  ),
};
