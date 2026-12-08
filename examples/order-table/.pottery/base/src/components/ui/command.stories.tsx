import * as React from "react";
import { Command, CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandSeparator, useCommandShortcut } from "@/components/ui/command";
import { sample } from "@/lib/sample";

// The list's screen-reader name is built-in text: "Suggestions" in English.
const labels = sample({ en: undefined, ko: { list: "검색 결과" } });

export default { title: "Navigation/Command", component: Command };

export const Default = {
  render: () => (
    <Command className="max-w-[24rem]" labels={labels}>
      <CommandInput placeholder={sample({ en: "Search commands or order numbers", ko: "명령이나 주문번호 검색" })} />
      <CommandList>
        <CommandEmpty>{sample({ en: "No results", ko: "결과가 없다" })}</CommandEmpty>
        <CommandGroup heading={sample({ en: "Go to", ko: "이동" })}>
          <CommandItem>{sample({ en: "All orders", ko: "전체 주문" })}</CommandItem>
          <CommandItem>{sample({ en: "Shipment status", ko: "배송 현황" })}</CommandItem>
        </CommandGroup>
        <CommandSeparator />
        <CommandGroup heading={sample({ en: "Actions", ko: "작업" })}>
          <CommandItem>{sample({ en: "Print labels in bulk", ko: "송장 일괄 출력" })}</CommandItem>
          <CommandItem>{sample({ en: "Export to Excel", ko: "엑셀로 내보내기" })}</CommandItem>
        </CommandGroup>
      </CommandList>
    </Command>
  ),
};

export const Empty = {
  render: () => (
    <Command className="max-w-[24rem]" labels={labels}>
      <CommandInput placeholder={sample({ en: "Search commands or order numbers", ko: "명령이나 주문번호 검색" })} />
      <CommandList>
        <CommandEmpty>{sample({ en: "No results", ko: "결과가 없다" })}</CommandEmpty>
      </CommandList>
    </Command>
  ),
};

export const Disabled = {
  render: () => (
    <Command className="max-w-[24rem]" labels={labels}>
      <CommandInput placeholder={sample({ en: "Search commands or order numbers", ko: "명령이나 주문번호 검색" })} />
      <CommandList>
        <CommandGroup heading={sample({ en: "Actions", ko: "작업" })}>
          <CommandItem>{sample({ en: "Print labels in bulk", ko: "송장 일괄 출력" })}</CommandItem>
          <CommandItem disabled>{sample({ en: "Close settlement (month-end only)", ko: "정산 마감(월말에만 가능)" })}</CommandItem>
        </CommandGroup>
      </CommandList>
    </Command>
  ),
};

export const FocusVisible = {
  render: () => (
    <Command className="max-w-[24rem]" labels={labels} label={sample({ en: "Search commands", ko: "명령 검색" })}>
      <CommandInput autoFocus placeholder={sample({ en: "Search commands or order numbers", ko: "명령이나 주문번호 검색" })} />
      <CommandList>
        <CommandItem>{sample({ en: "All orders", ko: "전체 주문" })}</CommandItem>
        <CommandItem>{sample({ en: "Shipment status", ko: "배송 현황" })}</CommandItem>
      </CommandList>
    </Command>
  ),
};

export const Dialog = {
  render: () => (
    <CommandDialog open onOpenChange={() => {}} labels={labels} label={sample({ en: "Command palette", ko: "명령 팔레트" })}>
      <CommandInput placeholder={sample({ en: "Search commands or order numbers", ko: "명령이나 주문번호 검색" })} />
      <CommandList>
        <CommandEmpty>{sample({ en: "No results", ko: "결과가 없다" })}</CommandEmpty>
        <CommandItem>{sample({ en: "All orders", ko: "전체 주문" })}</CommandItem>
        <CommandItem>{sample({ en: "Shipment status", ko: "배송 현황" })}</CommandItem>
      </CommandList>
    </CommandDialog>
  ),
};

function ShortcutPalette() {
  const [open, setOpen] = React.useState(false);
  useCommandShortcut(() => setOpen(true));
  return (
    <>
      <p className="text-body-sm text-fg-subtle">{sample({ en: "Press Ctrl+K (⌘K on a Mac) to open the palette.", ko: "Ctrl+K(Mac은 ⌘K)를 누르면 팔레트가 열린다." })}</p>
      <CommandDialog open={open} onOpenChange={setOpen} labels={labels} label={sample({ en: "Command palette", ko: "명령 팔레트" })}>
        <CommandInput placeholder={sample({ en: "Search commands or order numbers", ko: "명령이나 주문번호 검색" })} />
        <CommandList>
          <CommandItem>{sample({ en: "All orders", ko: "전체 주문" })}</CommandItem>
          <CommandItem>{sample({ en: "Shipment status", ko: "배송 현황" })}</CommandItem>
        </CommandList>
      </CommandDialog>
    </>
  );
}

/** `useCommandShortcut` binds ⌘K / Ctrl+K to open a CommandDialog. */
export const Shortcut = { render: () => <ShortcutPalette /> };
