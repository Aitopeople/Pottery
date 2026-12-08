import { Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarHeader, SidebarItem } from "@/components/ui/sidebar";

export default { title: "Foundation/Sidebar", component: Sidebar };

export const Default = {
  render: () => (
    <div className="h-[22rem] overflow-hidden rounded-md border border-line">
      <Sidebar>
        <SidebarHeader>주문 운영</SidebarHeader>
        <SidebarContent>
          <SidebarGroup label="주문">
            <SidebarItem href="#" active>
              전체 주문
            </SidebarItem>
            <SidebarItem href="#">취소·반품</SidebarItem>
            <SidebarItem href="#">배송 현황</SidebarItem>
          </SidebarGroup>
          <SidebarGroup label="상품">
            <SidebarItem href="#">상품 목록</SidebarItem>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter>
          <span className="text-label-sm text-fg-subtle">김하늘 · 운영팀</span>
        </SidebarFooter>
      </Sidebar>
    </div>
  ),
};

export const FocusVisible = {
  render: () => (
    <div className="h-[16rem] overflow-hidden rounded-md border border-line">
      <Sidebar>
        <SidebarHeader>주문 운영</SidebarHeader>
        <SidebarContent>
          <SidebarGroup label="주문">
            <SidebarItem href="#" active>
              전체 주문
            </SidebarItem>
            <SidebarItem href="#" ref={(el: HTMLAnchorElement | null) => el?.focus()}>
              취소·반품
            </SidebarItem>
          </SidebarGroup>
        </SidebarContent>
      </Sidebar>
    </div>
  ),
};
