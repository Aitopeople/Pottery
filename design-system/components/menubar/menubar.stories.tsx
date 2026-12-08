import { Menubar, MenubarContent, MenubarItem, MenubarMenu, MenubarSeparator, MenubarTrigger } from "@/components/ui/menubar";
import { sample } from "@/lib/sample";

export default { title: "Navigation/Menubar", component: Menubar };

export const Default = {
  render: () => (
    <Menubar>
      <MenubarMenu>
        <MenubarTrigger>{sample({ en: "File", ko: "파일" })}</MenubarTrigger>
        <MenubarContent>
          <MenubarItem>{sample({ en: "New order", ko: "새 주문" })}</MenubarItem>
          <MenubarItem>{sample({ en: "Export to Excel", ko: "엑셀로 내보내기" })}</MenubarItem>
          <MenubarSeparator />
          <MenubarItem>{sample({ en: "Print", ko: "인쇄" })}</MenubarItem>
        </MenubarContent>
      </MenubarMenu>
      <MenubarMenu>
        <MenubarTrigger>{sample({ en: "View", ko: "보기" })}</MenubarTrigger>
        <MenubarContent>
          <MenubarItem>{sample({ en: "Density: Compact", ko: "밀도: 촘촘하게" })}</MenubarItem>
          <MenubarItem>{sample({ en: "Density: Default", ko: "밀도: 기본" })}</MenubarItem>
        </MenubarContent>
      </MenubarMenu>
    </Menubar>
  ),
};
