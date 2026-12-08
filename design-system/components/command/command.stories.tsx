import { Command, CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandSeparator } from "@/components/ui/command";

export default { title: "Navigation/Command", component: Command };

export const Default = {
  render: () => (
    <Command className="max-w-[24rem]">
      <CommandInput placeholder="명령이나 주문번호 검색" />
      <CommandList>
        <CommandEmpty>결과가 없다</CommandEmpty>
        <CommandGroup heading="이동">
          <CommandItem>전체 주문</CommandItem>
          <CommandItem>배송 현황</CommandItem>
        </CommandGroup>
        <CommandSeparator />
        <CommandGroup heading="작업">
          <CommandItem>송장 일괄 출력</CommandItem>
          <CommandItem>엑셀로 내보내기</CommandItem>
        </CommandGroup>
      </CommandList>
    </Command>
  ),
};

export const Empty = {
  render: () => (
    <Command className="max-w-[24rem]">
      <CommandInput placeholder="명령이나 주문번호 검색" />
      <CommandList>
        <CommandEmpty>결과가 없다</CommandEmpty>
      </CommandList>
    </Command>
  ),
};

export const Disabled = {
  render: () => (
    <Command className="max-w-[24rem]">
      <CommandInput placeholder="명령이나 주문번호 검색" />
      <CommandList>
        <CommandGroup heading="작업">
          <CommandItem>송장 일괄 출력</CommandItem>
          <CommandItem disabled>정산 마감(월말에만 가능)</CommandItem>
        </CommandGroup>
      </CommandList>
    </Command>
  ),
};

export const FocusVisible = {
  render: () => (
    <Command className="max-w-[24rem]" label="명령 검색">
      <CommandInput autoFocus placeholder="명령이나 주문번호 검색" />
      <CommandList>
        <CommandItem>전체 주문</CommandItem>
        <CommandItem>배송 현황</CommandItem>
      </CommandList>
    </Command>
  ),
};

export const Dialog = {
  render: () => (
    <CommandDialog open onOpenChange={() => {}} label="명령 팔레트">
      <CommandInput placeholder="명령이나 주문번호 검색" />
      <CommandList>
        <CommandEmpty>결과가 없다</CommandEmpty>
        <CommandItem>전체 주문</CommandItem>
        <CommandItem>배송 현황</CommandItem>
      </CommandList>
    </CommandDialog>
  ),
};
