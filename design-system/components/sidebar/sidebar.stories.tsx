import { Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarHeader, SidebarItem } from "@/components/ui/sidebar";
import { sample } from "@/lib/sample";

export default { title: "Foundation/Sidebar", component: Sidebar };

export const Default = {
  render: () => (
    <div className="h-[22rem] overflow-hidden rounded-md border border-line">
      <Sidebar>
        <SidebarHeader>{sample({ en: "Order operations", ko: "주문 운영" })}</SidebarHeader>
        <SidebarContent>
          <SidebarGroup label={sample({ en: "Orders", ko: "주문" })}>
            <SidebarItem href="#" active>
              {sample({ en: "All orders", ko: "전체 주문" })}
            </SidebarItem>
            <SidebarItem href="#">{sample({ en: "Cancellations & returns", ko: "취소·반품" })}</SidebarItem>
            <SidebarItem href="#">{sample({ en: "Shipping status", ko: "배송 현황" })}</SidebarItem>
          </SidebarGroup>
          <SidebarGroup label={sample({ en: "Products", ko: "상품" })}>
            <SidebarItem href="#">{sample({ en: "Product list", ko: "상품 목록" })}</SidebarItem>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter>
          <span className="text-label-sm text-fg-subtle">{sample({ en: "Olivia Park · Operations", ko: "김하늘 · 운영팀" })}</span>
        </SidebarFooter>
      </Sidebar>
    </div>
  ),
};

export const FocusVisible = {
  render: () => (
    <div className="h-[16rem] overflow-hidden rounded-md border border-line">
      <Sidebar>
        <SidebarHeader>{sample({ en: "Order operations", ko: "주문 운영" })}</SidebarHeader>
        <SidebarContent>
          <SidebarGroup label={sample({ en: "Orders", ko: "주문" })}>
            <SidebarItem href="#" active>
              {sample({ en: "All orders", ko: "전체 주문" })}
            </SidebarItem>
            <SidebarItem href="#" ref={(el: HTMLAnchorElement | null) => el?.focus()}>
              {sample({ en: "Cancellations & returns", ko: "취소·반품" })}
            </SidebarItem>
          </SidebarGroup>
        </SidebarContent>
      </Sidebar>
    </div>
  ),
};
