import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandSeparator } from "@/components/ui/command";
import { sample } from "@/lib/sample";

export default { title: "Navigation/Command", component: Command };

export const Default = {
  render: () => (
    <Command className="max-w-[24rem]">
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
