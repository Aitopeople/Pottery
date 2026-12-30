import { TabsScroll } from "@/components/ui/tabs-scroll";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/ui/tabs";
import { sample } from "@/lib/sample";

export default { title: "Navigation/Tabs", component: Tabs };

export const Default = {
  tags: ["narrow"],
  keyboardFlow: () => [
    { press: "Tab" },
    { expectFocus: { role: "tab", name: sample({ en: "Profile", ko: "프로필" }), selected: true } },
    { press: "ArrowRight" }, { press: "Enter" },
    { expectFocus: { role: "tab", name: sample({ en: "Notifications", ko: "알림" }), selected: true } },
  ],
  args: { layout: "scroll", orientation: "horizontal", size: "md", variant: "line" },
  argTypes: {
    layout: { options: ["scroll", "fit", "wrap"] },
    orientation: { options: ["horizontal", "vertical"] },
    size: { options: ["sm", "md", "lg"] },
    variant: { options: ["line", "pill"] },
  },
  render: ({ layout, ...args }: import("react").ComponentProps<typeof Tabs> & Pick<import("react").ComponentProps<typeof TabsList>, "layout">) => (
    <Tabs {...args} defaultValue="info" className="max-w-[32rem]">
      <TabsList layout={layout}>
        <TabsTab value="info">{sample({ en: "Profile", ko: "프로필" })}</TabsTab>
        <TabsTab value="notifications">{sample({ en: "Notifications", ko: "알림" })}</TabsTab>
        <TabsTab value="log">{sample({ en: "Activity", ko: "활동" })}</TabsTab>
      </TabsList>
      <TabsPanel value="info">{sample({ en: "Alex Kim · alex@example.com", ko: "김하늘 · haneul@example.com" })}</TabsPanel>
      <TabsPanel value="notifications">{sample({ en: "Email notifications are on.", ko: "이메일 알림이 켜져 있어요." })}</TabsPanel>
      <TabsPanel value="log">{sample({ en: "Signed in today at 10:51", ko: "오늘 10:51에 로그인했어요." })}</TabsPanel>
    </Tabs>
  ),
};

export const Disabled = {
  render: () => (
    <Tabs defaultValue="info" className="max-w-[32rem]">
      <TabsList>
        <TabsTab value="info">{sample({ en: "Profile", ko: "프로필" })}</TabsTab>
        <TabsTab value="notifications">{sample({ en: "Notifications", ko: "알림" })}</TabsTab>
        <TabsTab value="security" disabled>
          {sample({ en: "Security", ko: "보안" })}
        </TabsTab>
      </TabsList>
      <TabsPanel value="info">{sample({ en: "Alex Kim · alex@example.com", ko: "김하늘 · haneul@example.com" })}</TabsPanel>
      <TabsPanel value="notifications">{sample({ en: "Email notifications are on.", ko: "이메일 알림이 켜져 있어요." })}</TabsPanel>
      <TabsPanel value="security">{sample({ en: "Two-step verification", ko: "2단계 인증" })}</TabsPanel>
    </Tabs>
  ),
};

export const FocusVisible = {
  render: () => (
    <Tabs defaultValue="info" className="max-w-[32rem]">
      <TabsList>
        <TabsTab value="info" autoFocus>
          {sample({ en: "Profile", ko: "프로필" })}
        </TabsTab>
        <TabsTab value="notifications">{sample({ en: "Notifications", ko: "알림" })}</TabsTab>
      </TabsList>
      <TabsPanel value="info">{sample({ en: "Alex Kim · alex@example.com", ko: "김하늘 · haneul@example.com" })}</TabsPanel>
      <TabsPanel value="notifications">{sample({ en: "Email notifications are on.", ko: "이메일 알림이 켜져 있어요." })}</TabsPanel>
    </Tabs>
  ),
};

/** The list sits left of the panels; `↑` and `↓` move between tabs. */
export const Vertical = {
  tags: ["reflow"],
  render: () => (
    <Tabs defaultValue="info" orientation="vertical" className="max-w-[32rem]">
      <TabsList>
        <TabsTab value="info">{sample({ en: "Profile", ko: "프로필" })}</TabsTab>
        <TabsTab value="notifications">{sample({ en: "Notifications", ko: "알림" })}</TabsTab>
        <TabsTab value="log">{sample({ en: "Activity", ko: "활동" })}</TabsTab>
      </TabsList>
      <TabsPanel value="info">{sample({ en: "Alex Kim · alex@example.com", ko: "김하늘 · haneul@example.com" })}</TabsPanel>
      <TabsPanel value="notifications">{sample({ en: "Email notifications are on.", ko: "이메일 알림이 켜져 있어요." })}</TabsPanel>
      <TabsPanel value="log">{sample({ en: "Signed in today at 10:51", ko: "오늘 10:51에 로그인했어요." })}</TabsPanel>
    </Tabs>
  ),
};

export const Wrapped = {
  ...Default,
  args: { ...Default.args, layout: "wrap", variant: "pill" },
  tags: ["reflow", "narrow"],
};

export const Fitted = {
  ...Default,
  args: { ...Default.args, layout: "fit" },
  tags: ["reflow", "narrow"],
};

export const ScrollableTabs = {
  render: () => {
    const months = Array.from({ length: 12 }, (_, i) => sample({ en: `Month ${i + 1}`, ko: `${i + 1}월` }));
    return <Tabs defaultValue={months[0]} className="max-w-[20rem]">
      <TabsScroll previous={sample({ en: "Back", ko: "이전" })} next={sample({ en: "More", ko: "다음" })}>
        <TabsList layout="scroll" aria-label={sample({ en: "Month", ko: "월" })}>
          {months.map(m => <TabsTab key={m} value={m}>{m}</TabsTab>)}
        </TabsList>
      </TabsScroll>
      {months.map(m => <TabsPanel key={m} value={m}>{m} · {sample({ en: "Schedule", ko: "일정" })}</TabsPanel>)}
    </Tabs>;
  },
};

import { useRef, useState } from "react";
import { useTabDismiss } from "@/components/ui/tabs-dismiss";

function Documents() {
  const initial = sample({en:["Notes","Outline","Review"],ko:["메모","목차","검토"]});
  const [names, setNames] = useState(initial);
  const [active, setActive] = useState<string | null>(names[0]);
  const fallback = useRef<HTMLButtonElement>(null);
  const close = useTabDismiss(names.map(id => ({id})),active,(id,next) => {
    setNames(names.filter(n=>n!==id));
    setActive(next);
  },fallback);
  return <div className="grid w-full gap-sm">
    <button ref={fallback} className="justify-self-start text-body-sm text-primary-fg" onClick={()=>{setNames(initial);setActive(initial[0]);}}>
      {sample({en:"Reset documents",ko:"문서 초기화"})}
    </button>
    {active != null && <Tabs value={active} onValueChange={value=>setActive(String(value))}>
      <TabsList>{names.map(n=><TabsTab key={n} value={n} {...close.tabProps(n)}>{n}</TabsTab>)}</TabsList>
      {names.map(n=><TabsPanel key={n} value={n}>
        <button type="button" data-tab-dismiss="" className="p-xs text-body-sm" onClick={()=>close.request(n)}>
          {sample({en:"Close",ko:"닫기"})} · {n}
        </button>
      </TabsPanel>)}
    </Tabs>}
  </div>;
}
export const Dismissible = { render: () => <Documents /> };
