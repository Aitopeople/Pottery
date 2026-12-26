import { Menubar, MenubarContent, MenubarItem, MenubarMenu, MenubarSeparator, MenubarTrigger } from "@/components/ui/menubar";
import { sample } from "@/lib/sample";

export default { title: "Navigation/Menubar", component: Menubar };

export const Default = {
  keyboardFlow: () => {
    const file = { role: "menuitem", name: sample({ en: "File", ko: "파일" }) };
    return [
      { press: "Tab" }, { expectFocus: file }, { press: "Enter" },
      { expectFocus: { role: "menuitem", name: sample({ en: "New spreadsheet", ko: "새 스프레드시트" }) } },
      { press: "End" }, { expectFocus: { role: "menuitem", name: sample({ en: "Print", ko: "인쇄" }) } },
      { press: "Escape" }, { expectFocus: { ...file, expanded: false } },
      { press: "ArrowRight" }, { expectFocus: { role: "menuitem", name: sample({ en: "View", ko: "보기" }) } },
    ];
  },
  render: () => (
    <Menubar>
      <MenubarMenu>
        <MenubarTrigger>{sample({ en: "File", ko: "파일" })}</MenubarTrigger>
        <MenubarContent>
          <MenubarItem>{sample({ en: "New spreadsheet", ko: "새 스프레드시트" })}</MenubarItem>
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

export const Open = {
  render: () => (
    <Menubar>
      <MenubarMenu defaultOpen>
        <MenubarTrigger>{sample({ en: "Edit", ko: "편집" })}</MenubarTrigger>
        <MenubarContent>
          <MenubarItem>{sample({ en: "Undo", ko: "실행 취소" })}</MenubarItem>
          <MenubarItem>{sample({ en: "Redo", ko: "다시 실행" })}</MenubarItem>
          <MenubarSeparator />
          <MenubarItem>{sample({ en: "Select all", ko: "모두 선택" })}</MenubarItem>
        </MenubarContent>
      </MenubarMenu>
      <MenubarMenu>
        <MenubarTrigger>{sample({ en: "View", ko: "보기" })}</MenubarTrigger>
        <MenubarContent>
          <MenubarItem>{sample({ en: "Freeze columns", ko: "열 고정" })}</MenubarItem>
        </MenubarContent>
      </MenubarMenu>
    </Menubar>
  ),
};

export const Disabled = {
  render: () => (
    <Menubar>
      <MenubarMenu defaultOpen>
        <MenubarTrigger>{sample({ en: "Edit", ko: "편집" })}</MenubarTrigger>
        <MenubarContent>
          <MenubarItem disabled>{sample({ en: "Undo", ko: "실행 취소" })}</MenubarItem>
          <MenubarItem>{sample({ en: "Select all", ko: "모두 선택" })}</MenubarItem>
        </MenubarContent>
      </MenubarMenu>
    </Menubar>
  ),
};

export const FocusVisible = {
  render: () => (
    <Menubar>
      <MenubarMenu>
        <MenubarTrigger autoFocus>{sample({ en: "File", ko: "파일" })}</MenubarTrigger>
        <MenubarContent>
          <MenubarItem>{sample({ en: "New spreadsheet", ko: "새 스프레드시트" })}</MenubarItem>
        </MenubarContent>
      </MenubarMenu>
      <MenubarMenu>
        <MenubarTrigger>{sample({ en: "View", ko: "보기" })}</MenubarTrigger>
        <MenubarContent>
          <MenubarItem>{sample({ en: "Freeze columns", ko: "열 고정" })}</MenubarItem>
        </MenubarContent>
      </MenubarMenu>
    </Menubar>
  ),
};
