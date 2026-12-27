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
  sample({ en: "People who visited the digital archive and studio this month", ko: "한 달 동안 온라인 아카이브와 오프라인 작업실을 방문한 사람 수" }),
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
      ko: ["방문", "온라인아카이브와오프라인작업실에서측정한이번달전체방문횟수", "신규", "재방문"],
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

// Each example uses the same slots. No product layout is selected by a variant.
export const Centered = {
  tags: ["reflow", "narrow"],
  args: { textAlign: "center", actions: "center" },
  argTypes: { textAlign: { options: ["start", "center", "end"] }, actions: { options: ["start", "center", "end", "between"] } },
  render: (args: CardProps) => (
    <Card variant="filled" className="mx-auto max-w-[24rem] py-xl" {...args}>
      <CardHeader>
        <CardTitle>{sample({ en: "Your pieces are ready", ko: "작품이 완성됐어요" })}</CardTitle>
        <CardDescription>{sample({ en: "Pick up at the studio by Saturday.", ko: "토요일까지 공방에서 찾아가세요." })}</CardDescription>
      </CardHeader>
      <CardFooter><Button>{sample({ en: "Choose a time", ko: "방문 시간 선택" })}</Button></CardFooter>
    </Card>
  ),
};

function Vessel() {
  return (
    <svg viewBox="0 0 240 160" aria-hidden="true" className="block w-full rounded-md bg-primary-subtle text-primary-fg">
      <ellipse cx="122" cy="138" rx="73" ry="7" fill="currentColor" opacity=".14" />
      <path d="M96 27h48l-3 23c38 16 53 48 13 85H86C46 98 61 66 99 50Z" fill="currentColor" />
      <ellipse cx="120" cy="27" rx="24" ry="4" className="fill-surface" />
      <path d="M65 84q55 20 110 0M65 90q55 20 110 0M65 96q55 20 110 0" fill="none" className="stroke-surface" strokeWidth="2" />
    </svg>
  );
}

export const Horizontal = {
  tags: ["reflow", "narrow"],
  render: () => (
    <Card variant="outlined" className="flex-row flex-wrap items-center gap-lg">
      <div className="min-w-0 basis-[9rem] grow"><Vessel /></div>
      <CardHeader className="min-w-0 grow-[3] basis-[15rem]">
        <CardDescription>{sample({ en: "Weekend workshop", ko: "주말 워크숍" })}</CardDescription>
        <CardTitle>{sample({ en: "Throw a porcelain vase", ko: "물레로 만드는 백자 화병" })}</CardTitle>
        <CardContent>{sample({ en: "90 minutes · Materials included", ko: "90분 · 재료비 포함" })}</CardContent>
      </CardHeader>
      <CardFooter><Button variant="secondary">{sample({ en: "Reserve", ko: "예약" })}</Button></CardFooter>
    </Card>
  ),
};

export const Media = {
  tags: ["reflow"],
  render: () => (
    <Card variant="flat" className="max-w-[26rem] gap-xs" textAlign="end">
      <Vessel />
      <CardTitle>{sample({ en: "Three lines in cobalt", ko: "코발트 세 줄" })}</CardTitle>
      <CardDescription>{sample({ en: "Porcelain · 24 cm", ko: "백자 · 24cm" })}</CardDescription>
    </Card>
  ),
};

export const Split = {
  tags: ["reflow", "narrow"],
  render: () => (
    <Card variant="outlined" className="max-w-[32rem]">
      <CardHeader className="flex-row flex-wrap items-baseline justify-between gap-xs">
        <CardTitle>{sample({ en: "Monthly views", ko: "월간 조회 수" })}</CardTitle>
        <CardDescription className="ms-auto text-end text-display-md tabular-nums text-fg">
          {sample({ en: "48,000", ko: "48,000회" })}
        </CardDescription>
      </CardHeader>
      <CardFooter className="border-t border-line pt-md">
        <Button className="w-full">{sample({ en: "View details", ko: "자세히 보기" })}</Button>
      </CardFooter>
    </Card>
  ),
};

export const Profile = {
  render: () => (
    <Card variant="flat" classNames={{ header: "items-center text-center", footer: "justify-between" }}>
      <CardHeader>
        <div aria-hidden className="mb-xs grid size-(--spacing-3xl) place-items-center rounded-full bg-surface-inverse text-surface">
          {sample({ en: "SY", ko: "서윤" })}
        </div>
        <CardTitle>{sample({ en: "Seoyun Han", ko: "한서윤" })}</CardTitle>
        <CardDescription>{sample({ en: "Ceramic artist", ko: "도예가" })}</CardDescription>
      </CardHeader>
      <CardFooter>
        <Button variant="ghost">{sample({ en: "Portfolio", ko: "작품 보기" })}</Button>
        <Button variant="secondary">{sample({ en: "Follow", ko: "팔로우" })}</Button>
      </CardFooter>
    </Card>
  ),
};

export const Asymmetric = {
  tags: ["reflow", "narrow"],
  render: () => (
    <Card unstyled className="grid min-w-0 gap-lg border-s-4 border-primary ps-lg text-fg wrap-anywhere">
      <CardDescription className="text-caption text-fg-subtle">{sample({ en: "Studio notes · 04", ko: "공방 기록 · 04" })}</CardDescription>
      <CardTitle className="max-w-[14ch] text-display-md font-semibold break-keep">
        {sample({ en: "A glaze shaped by the tide", ko: "밀물과 썰물이 빚은 유약" })}
      </CardTitle>
      <CardContent className="max-w-[32ch] justify-self-end text-end text-body-sm">
        {sample({ en: "We tested ash from driftwood on six clay bodies.", ko: "바다가 밀어 올린 나무의 재를 여섯 가지 흙에 발라 보았습니다." })}
      </CardContent>
    </Card>
  ),
};

export const OptionalHeader = {
  tags: ["reflow"],
  render: () => (
    <CardGroup columns={2} align="compare" gridClassName="gap-lg">
      <Card variant="filled" style={{ gap: 31 }}>
        <CardHeader><CardTitle>{sample({ en: "New requests", ko: "신규 요청" })}</CardTitle></CardHeader>
        <CardContent>{sample({ en: "Awaiting review", ko: "검토 대기 중" })}</CardContent>
      </Card>
      <Card variant="outlined" textAlign="end" style={{ rowGap: 31 }}>
        <CardContent>{sample({ en: "Review by Friday", ko: "금요일까지 검토" })}</CardContent>
      </Card>
    </CardGroup>
  ),
};

export const MixedSurfaces = {
  render: () => (
    <CardGroup align="compare" columns={2} gridClassName="gap-lg">
      <Card unstyled className="self-center text-center">
        <CardTitle>{sample({ en: "Workshop", ko: "공방" })}</CardTitle>
      </Card>
      <Card variant="filled" className="gap-xs @min-[42rem]:gap-xl">
        <CardHeader><CardTitle>{sample({ en: "Kiln schedule", ko: "가마 일정" })}</CardTitle></CardHeader>
        <CardContent>{sample({ en: "Friday afternoon", ko: "금요일 오후" })}</CardContent>
      </Card>
    </CardGroup>
  ),
};

export const LocalRhythm = {
  tags: ["reflow", "narrow"],
  render: () => (
    <CardGroup columns={2} align="compare" gridClassName="gap-x-md gap-y-lg">
      <Card variant="filled" className="gap-xs @min-[44rem]:gap-xl" textAlign="center">
        <CardHeader><CardTitle>{sample({ en: "Morning", ko: "오전" })}</CardTitle></CardHeader>
        <CardContent>09:00</CardContent>
      </Card>
      <Card variant="outlined" textAlign="end">
        <CardHeader><CardTitle>{sample({ en: "Afternoon", ko: "오후" })}</CardTitle></CardHeader>
        <CardContent>14:00</CardContent>
      </Card>
      <Card variant="flat"><CardContent>{sample({ en: "Studio", ko: "작업실" })}</CardContent></Card>
      <Card variant="flat" textAlign="end"><CardContent>{sample({ en: "Garden", ko: "정원" })}</CardContent></Card>
    </CardGroup>
  ),
};

export const MixedRegions = {
  tags: ["narrow", "reflow"],
  render: () => <CardGroup columns={2} align="compare">
    <Card variant="flat" className="gap-[21px_8px]">
      <div className="text-display-md">01</div>
      <p>{sample({ en: "Open composition", ko: "자유로운 구성" })}</p>
    </Card>
    <Card textAlign="end" variant="filled">
      <CardContent>{sample({ en: "Another perspective", ko: "다른 시선" })}</CardContent>
    </Card>
  </CardGroup>,
};
