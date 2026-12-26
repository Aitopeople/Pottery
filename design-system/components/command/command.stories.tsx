import * as React from "react";
import { Command, CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandSeparator, useCommandShortcut } from "@/components/ui/command";
import { sample } from "@/lib/sample";

const search = () => sample({ en: "Search commands", ko: "명령 검색" });
// The list's screen-reader name is built-in text: "Suggestions" in English.
const labels = sample({ en: undefined, ko: { list: "검색 결과" } });

export default { title: "Navigation/Command", component: Command };

export const Default = {
  keyboardFlow: () => {
    const field = { role: "combobox", name: search() };
    return [
      { press: "Tab" }, { expectFocus: { ...field, expanded: true } },
      { press: "x" }, { expectFocus: { ...field, value: "x" } },
      { press: "Backspace" }, { expectFocus: { ...field, value: "" } },
    ];
  },
  render: () => (
    <Command className="max-w-[24rem]" labels={labels} label={search()}>
      <CommandInput placeholder={search()} />
      <CommandList>
        <CommandEmpty>{sample({ en: "No results", ko: "검색 결과가 없어요" })}</CommandEmpty>
        <CommandGroup heading={sample({ en: "Go to", ko: "이동" })}>
          <CommandItem>{sample({ en: "Recent files", ko: "최근 파일" })}</CommandItem>
          <CommandItem>{sample({ en: "Settings", ko: "설정" })}</CommandItem>
        </CommandGroup>
        <CommandSeparator />
        <CommandGroup heading={sample({ en: "Actions", ko: "작업" })}>
          <CommandItem>{sample({ en: "New document", ko: "새 문서 만들기" })}</CommandItem>
          <CommandItem>{sample({ en: "New folder", ko: "새 폴더 만들기" })}</CommandItem>
        </CommandGroup>
      </CommandList>
    </Command>
  ),
};

export const Empty = {
  render: () => (
    <Command className="max-w-[24rem]" labels={labels} label={search()}>
      <CommandInput placeholder={search()} />
      <CommandList>
        <CommandEmpty>{sample({ en: "No results", ko: "검색 결과가 없어요" })}</CommandEmpty>
      </CommandList>
    </Command>
  ),
};

export const Disabled = {
  render: () => (
    <Command className="max-w-[24rem]" labels={labels} label={search()}>
      <CommandInput placeholder={search()} />
      <CommandList>
        <CommandGroup heading={sample({ en: "Actions", ko: "작업" })}>
          <CommandItem>{sample({ en: "New document", ko: "새 문서 만들기" })}</CommandItem>
          <CommandItem disabled>{sample({ en: "Invite members (admins only)", ko: "멤버 초대 (관리자 전용)" })}</CommandItem>
        </CommandGroup>
      </CommandList>
    </Command>
  ),
};

export const FocusVisible = {
  render: () => (
    <Command className="max-w-[24rem]" labels={labels} label={search()}>
      <CommandInput autoFocus placeholder={search()} />
      <CommandList>
        <CommandItem>{sample({ en: "Recent files", ko: "최근 파일" })}</CommandItem>
        <CommandItem>{sample({ en: "Settings", ko: "설정" })}</CommandItem>
      </CommandList>
    </Command>
  ),
};

export const Dialog = {
  render: () => (
    <CommandDialog open onOpenChange={() => {}} labels={labels} label={sample({ en: "Command palette", ko: "명령 팔레트" })}>
      <CommandInput placeholder={search()} />
      <CommandList>
        <CommandEmpty>{sample({ en: "No results", ko: "검색 결과가 없어요" })}</CommandEmpty>
        <CommandItem>{sample({ en: "Recent files", ko: "최근 파일" })}</CommandItem>
        <CommandItem>{sample({ en: "Settings", ko: "설정" })}</CommandItem>
      </CommandList>
    </CommandDialog>
  ),
};

function ShortcutPalette() {
  const [open, setOpen] = React.useState(false);
  useCommandShortcut(() => setOpen(true));
  return (
    <>
      <p className="text-body-sm text-fg-subtle">{sample({ en: "Press Ctrl+K (⌘K on a Mac) to open the palette.", ko: "Ctrl+K(Mac은 ⌘K)를 누르면 팔레트가 열려요." })}</p>
      <CommandDialog open={open} onOpenChange={setOpen} labels={labels} label={sample({ en: "Command palette", ko: "명령 팔레트" })}>
        <CommandInput placeholder={search()} />
        <CommandList>
          <CommandItem>{sample({ en: "Recent files", ko: "최근 파일" })}</CommandItem>
          <CommandItem>{sample({ en: "Settings", ko: "설정" })}</CommandItem>
        </CommandList>
      </CommandDialog>
    </>
  );
}

/** `useCommandShortcut` binds ⌘K / Ctrl+K to open a CommandDialog. */
export const Shortcut = { render: () => <ShortcutPalette /> };
