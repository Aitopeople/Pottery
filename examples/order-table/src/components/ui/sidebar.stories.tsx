import { Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarHeader, SidebarItem } from "@/components/ui/sidebar";
import { sample } from "@/lib/sample";

export default { title: "Foundation/Sidebar", component: Sidebar };

export const Default = {
  tags: ["reflow"],
  render: () => (
    <div className="h-[22rem] overflow-hidden rounded-md border border-line">
      <Sidebar>
        <SidebarHeader>{sample({ en: "Workspace", ko: "작업 공간" })}</SidebarHeader>
        <SidebarContent>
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
        <SidebarFooter>
          <span className="text-label-sm text-fg-subtle">{sample({ en: "Olivia Park · Design", ko: "김하늘 · 디자인팀" })}</span>
        </SidebarFooter>
      </Sidebar>
    </div>
  ),
};

export const FocusVisible = {
  render: () => (
    <div className="h-[16rem] overflow-hidden rounded-md border border-line">
      <Sidebar>
        <SidebarHeader>{sample({ en: "Workspace", ko: "작업 공간" })}</SidebarHeader>
        <SidebarContent>
          <SidebarGroup label={sample({ en: "Tasks", ko: "작업" })}>
            <SidebarItem href="#" active>
              {sample({ en: "All tasks", ko: "전체 작업" })}
            </SidebarItem>
            <SidebarItem href="#" ref={(el: HTMLAnchorElement | null) => el?.focus()}>
              {sample({ en: "My tasks", ko: "내 작업" })}
            </SidebarItem>
          </SidebarGroup>
        </SidebarContent>
      </Sidebar>
    </div>
  ),
};
