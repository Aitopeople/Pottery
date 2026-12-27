import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { PageShell } from "@/components/ui/page-shell";
import { Section } from "@/components/ui/section";
import { Sidebar, SidebarContent, SidebarGroup, SidebarHeader, SidebarItem } from "@/components/ui/sidebar";
import { Stat, StatGroup } from "@/components/ui/stat";
import { sample } from "@/lib/sample";

export default { title: "Layout/Page shell", component: PageShell };

const shellLabels = () => sample({ en: undefined, ko: { menu: "메뉴 열기", navigation: "메뉴", close: "메뉴 닫기" } });
const statLabels = () => sample({ en: undefined, ko: { noChange: "이전과 같음", vsPrevious: "이전 대비", missing: "값 없음" } });

function Nav() {
  return (
    <Sidebar>
      <SidebarHeader>{sample({ en: "Workspace", ko: "작업 공간" })}</SidebarHeader>
      <SidebarContent aria-label={sample({ en: "Main", ko: "주 메뉴" })}>
        <SidebarGroup label={sample({ en: "Tasks", ko: "작업" })}>
          <SidebarItem href="#" active>
            {sample({ en: "All tasks", ko: "전체 작업" })}
          </SidebarItem>
          <SidebarItem href="#">{sample({ en: "My tasks", ko: "내 작업" })}</SidebarItem>
          <SidebarItem href="#">{sample({ en: "Completed", ko: "완료한 작업" })}</SidebarItem>
        </SidebarGroup>
        <SidebarGroup label={sample({ en: "Team", ko: "팀" })}>
          <SidebarItem href="#">{sample({ en: "Members", ko: "멤버" })}</SidebarItem>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}

function Summary() {
  return (
    <Section aria-labelledby="page-shell-summary">
      <h2 id="page-shell-summary" className="mb-md text-heading-sm font-semibold text-fg">
        {sample({ en: "Today", ko: "오늘" })}
      </h2>
      <StatGroup label={sample({ en: "Today's tasks", ko: "오늘 작업" })}>
        <Stat label={sample({ en: "Created", ko: "새 작업" })} value={23} previous={19} labels={statLabels()} />
        <Stat label={sample({ en: "Completed", ko: "완료" })} value={16} previous={12} labels={statLabels()} />
        <Stat label={sample({ en: "Overdue", ko: "기한 초과" })} value={7} previous={4} goodWhen="down" labels={statLabels()} />
      </StatGroup>
    </Section>
  );
}

function Recent() {
  return (
    <Section aria-labelledby="page-shell-recent">
      <Card variant="flat">
        <CardHeader>
          <CardTitle headingLevel={2} id="page-shell-recent">
            {sample({ en: "Recent activity", ko: "최근 활동" })}
          </CardTitle>
          <CardDescription>{sample({ en: "Olivia Park requested a review.", ko: "김하늘 님이 검토를 요청했어요." })}</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-body-sm text-fg-subtle">{sample({ en: "Update the onboarding guide · 10 minutes ago", ko: "온보딩 가이드 수정 · 10분 전" })}</p>
        </CardContent>
      </Card>
    </Section>
  );
}

const title = () => sample({ en: "All tasks", ko: "전체 작업" });
const description = () => sample({ en: "23 new tasks today", ko: "오늘 추가한 작업 23개" });
const newTask = () => <Button>{sample({ en: "New task", ko: "작업 추가" })}</Button>;

/** One column: header, then the sections. */
export const Default = {
  args: { width: "default", title: title(), description: description() },
  argTypes: { width: { options: ["default", "md", "lg", "wide", "full", "narrow"] } },
  render: (args: { width: "default" | "md" | "lg" | "wide" | "full" | "narrow"; title: string; description: string }) => (
    <PageShell {...args} actions={newTask()}>
      <Summary />
      <Recent />
    </PageShell>
  ),
};

export const CustomHeading = {
  tags: ["reflow"],
  render: () => (
    <PageShell width="narrow">
      <article className="flex min-w-0 flex-col gap-sm wrap-anywhere">
        <p className="text-label-sm text-fg-subtle">{sample({ en: "Field notes", ko: "현장 기록" })}</p>
        <h1 className="text-page-title font-semibold text-fg">
          {sample({ en: "How the city sounds before sunrise", ko: "해가 뜨기 전 도시에서 들리는 소리" })}
        </h1>
        <p className="text-body-sm text-fg">{sample({ en: "The first train crossed the bridge just before dawn.", ko: "동이 트기 직전에 첫차가 다리를 건넜어요." })}</p>
      </article>
    </PageShell>
  ),
};

/** Navigation beside the content from lg up; below lg it opens from the menu button before the title. */
export const WithSidebar = {
  render: () => (
    <PageShell title={title()} description={description()} actions={newTask()} sidebar={<Nav />} labels={shellLabels()}>
      <Summary />
      <Recent />
    </PageShell>
  ),
};

/** One row of page-wide filters under the header. */
export const WithFilters = {
  render: () => (
    <PageShell
      title={title()}
      description={description()}
      actions={newTask()}
      filters={
        <>
          <div className="grow basis-[14rem]">
            <Input type="search" aria-label={sample({ en: "Search tasks", ko: "작업 검색" })} placeholder={sample({ en: "Title or assignee", ko: "제목 또는 담당자" })} />
          </div>
          <div className="basis-[12rem]">
            <NativeSelect aria-label={sample({ en: "Status", ko: "상태" })} defaultValue="all">
              <option value="all">{sample({ en: "All statuses", ko: "모든 상태" })}</option>
              <option value="active">{sample({ en: "In progress", ko: "진행 중" })}</option>
              <option value="done">{sample({ en: "Done", ko: "완료" })}</option>
            </NativeSelect>
          </div>
        </>
      }
    >
      <Recent />
    </PageShell>
  ),
};

/** `width="default"`: content up to container.2xl, centred. */
export const WidthDefault = {
  render: () => (
    <PageShell title={title()} description={sample({ en: "Content up to 86rem wide", ko: "내용 폭은 최대 86rem" })}>
      <Summary />
      <Recent />
    </PageShell>
  ),
};

export const WidthMd = {
  render: () => (
    <PageShell title={title()} description={description()} width="md">
      <Recent />
    </PageShell>
  ),
};

export const WidthLg = {
  render: () => (
    <PageShell title={title()} description={description()} width="lg">
      <Summary />
      <Recent />
    </PageShell>
  ),
};

/** `width="wide"`: no max width, gutters kept. For wide tables and boards. */
export const WidthWide = {
  render: () => (
    <PageShell title={title()} description={sample({ en: "No max width, with gutters", ko: "너비 제한 없이 좌우 여백만 유지해요" })} width="wide">
      <Summary />
      <Recent />
    </PageShell>
  ),
};

/** `width="full"`: content edge to edge; the header and filters keep their gutters. */
export const WidthFull = {
  render: () => (
    <PageShell title={title()} description={sample({ en: "Content edge to edge", ko: "내용을 가장자리까지" })} width="full">
      <Section aria-label={sample({ en: "Task board", ko: "작업 보드" })}>
        <div className="flex h-[16rem] items-center justify-center border-y border-line bg-surface-muted text-body-sm text-fg-subtle">{sample({ en: "Task board", ko: "작업 보드" })}</div>
      </Section>
    </PageShell>
  ),
};

/** `spacing="none"` with `width="full"`: the page fills the window and lays itself out; the shell keeps the landmark and the navigation. */
export const SpacingNone = {
  tags: ["reflow"],
  render: () => (
    <PageShell width="full" spacing="none" sidebar={<Nav />} labels={shellLabels()} className="h-dvh">
      <div className="grid min-h-0 flex-1 md:grid-cols-[2fr_1fr]">
        <section aria-labelledby="page-shell-draft" className="flex min-w-0 flex-col justify-end gap-sm overflow-y-auto bg-surface-muted p-lg">
          <h1 id="page-shell-draft" className="text-page-title font-semibold wrap-anywhere text-fg">{sample({ en: "Morning river, take four", ko: "아침 강, 네 번째 녹음" })}</h1>
          <p className="text-body-sm text-fg">{sample({ en: "Recorded at 05:40 by the east bank", ko: "05:40, 동쪽 강변에서 녹음" })}</p>
        </section>
        <aside aria-label={sample({ en: "Notes", ko: "메모" })} className="min-w-0 border-t border-line p-lg md:border-t-0 md:border-s">
          <p className="text-body-sm wrap-anywhere text-fg">{sample({ en: "Wind picks up after the second minute.", ko: "2분이 지나면 바람 소리가 커져요." })}</p>
        </aside>
      </div>
    </PageShell>
  ),
};

/** `width="narrow"`: the header and the content share one centred column of container.sm. For a page that is one short form. */
export const WidthNarrow = {
  render: () => (
    <PageShell
      title={sample({ en: "Reset your password", ko: "비밀번호 재설정" })}
      description={sample({ en: "Enter the email you sign in with and we'll send you a reset link.", ko: "로그인에 쓰는 이메일을 입력하면 재설정 링크를 보내 드려요." })}
      width="narrow"
    >
      <Section aria-label={sample({ en: "Reset link", ko: "재설정 링크" })}>
        <form className="flex flex-col gap-md" onSubmit={(event) => event.preventDefault()}>
          <Field>
            <FieldLabel>{sample({ en: "Email", ko: "이메일" })}</FieldLabel>
            <Input type="email" autoComplete="email" />
          </Field>
          <div>
            <Button type="submit">{sample({ en: "Send reset link", ko: "재설정 링크 보내기" })}</Button>
          </div>
        </form>
      </Section>
    </PageShell>
  ),
};

/** A long title wraps; the actions stay beside it while there is room, then move under it. */
export const LongTitle = {
  tags: ["reflow"],
  render: () => (
    <PageShell
      title={sample({ en: "Updates to the onboarding guide awaiting review from the design team this week", ko: "이번 주 디자인팀의 검토를 기다리는 온보딩 가이드 수정 사항" })}
      description={sample({ en: "Most recent requests first", ko: "최근 요청부터 보여 드려요" })}
      actions={<Button variant="secondary">{sample({ en: "Export", ko: "내보내기" })}</Button>}
      sidebar={<Nav />}
      labels={shellLabels()}
    >
      <Recent />
    </PageShell>
  ),
};

/** Several actions wrap onto more lines under the title instead of pushing the page sideways. */
export const ManyActions = {
  tags: ["reflow", "density-aware"],
  render: () => (
    <PageShell
      title={title()}
      description={description()}
      actions={
        <>
          <Button variant="ghost">{sample({ en: "Print task list", ko: "작업 목록 인쇄" })}</Button>
          <Button variant="secondary">{sample({ en: "Export to spreadsheet", ko: "엑셀로 내보내기" })}</Button>
          <Button variant="secondary">{sample({ en: "Bulk status change", ko: "상태 일괄 변경" })}</Button>
          <Button>{sample({ en: "New task", ko: "작업 추가" })}</Button>
        </>
      }
    >
      <Recent />
    </PageShell>
  ),
};

export const EmbeddedWorkspace = {
  tags: ["reflow"],
  render: () => (
    <div className="@container max-w-[34rem]">
      <PageShell respondTo="container" labels={shellLabels()} sidebar={<Nav />}
        title={sample({ en: "Workspace", ko: "작업 공간" })}>
        <Section>{sample({ en: "No tasks due today.", ko: "오늘 마감인 작업이 없어요." })}</Section>
      </PageShell>
    </div>
  ),
};
