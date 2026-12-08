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

export const Open = {
  render: () => (
    <Menubar>
      <MenubarMenu defaultOpen>
        <MenubarTrigger>편집</MenubarTrigger>
        <MenubarContent>
          <MenubarItem>실행 취소</MenubarItem>
          <MenubarItem>다시 실행</MenubarItem>
          <MenubarSeparator />
          <MenubarItem>모두 선택</MenubarItem>
        </MenubarContent>
      </MenubarMenu>
      <MenubarMenu>
        <MenubarTrigger>보기</MenubarTrigger>
        <MenubarContent>
          <MenubarItem>열 고정</MenubarItem>
        </MenubarContent>
      </MenubarMenu>
    </Menubar>
  ),
};

export const Disabled = {
  render: () => (
    <Menubar>
      <MenubarMenu defaultOpen>
        <MenubarTrigger>편집</MenubarTrigger>
        <MenubarContent>
          <MenubarItem disabled>실행 취소</MenubarItem>
          <MenubarItem>모두 선택</MenubarItem>
        </MenubarContent>
      </MenubarMenu>
    </Menubar>
  ),
};

export const FocusVisible = {
  render: () => (
    <Menubar>
      <MenubarMenu>
        <MenubarTrigger autoFocus>파일</MenubarTrigger>
        <MenubarContent>
          <MenubarItem>새 주문</MenubarItem>
        </MenubarContent>
      </MenubarMenu>
      <MenubarMenu>
        <MenubarTrigger>보기</MenubarTrigger>
        <MenubarContent>
          <MenubarItem>열 고정</MenubarItem>
        </MenubarContent>
      </MenubarMenu>
    </Menubar>
  ),
};
