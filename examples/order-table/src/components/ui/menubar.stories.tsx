import { Menubar, MenubarContent, MenubarItem, MenubarMenu, MenubarSeparator, MenubarTrigger } from "@/components/ui/menubar";

export default { title: "Navigation/Menubar", component: Menubar };

export const Default = {
  render: () => (
    <Menubar>
      <MenubarMenu>
        <MenubarTrigger>파일</MenubarTrigger>
        <MenubarContent>
          <MenubarItem>새 주문</MenubarItem>
          <MenubarItem>엑셀로 내보내기</MenubarItem>
          <MenubarSeparator />
          <MenubarItem>인쇄</MenubarItem>
        </MenubarContent>
      </MenubarMenu>
      <MenubarMenu>
        <MenubarTrigger>보기</MenubarTrigger>
        <MenubarContent>
          <MenubarItem>밀도: 촘촘하게</MenubarItem>
          <MenubarItem>밀도: 기본</MenubarItem>
        </MenubarContent>
      </MenubarMenu>
    </Menubar>
  ),
};
