import { SearchIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { sample } from "@/lib/sample";

export default {
  title: "Forms/Input Group",
  component: InputGroup,
};

export const Default = {
  render: () => (
    <div className="flex max-w-[20rem] flex-col gap-sm">
      <InputGroup>
        <InputGroupAddon>
          <SearchIcon size={16} aria-hidden />
        </InputGroupAddon>
        <InputGroupInput placeholder={sample({ en: "Search orders", ko: "주문 검색" })} aria-label={sample({ en: "Search orders", ko: "주문 검색" })} />
      </InputGroup>
      <InputGroup>
        <InputGroupInput placeholder="0" aria-label={sample({ en: "Weight", ko: "무게" })} inputMode="decimal" />
        <InputGroupAddon>kg</InputGroupAddon>
      </InputGroup>
    </div>
  ),
};

export const WithButton = {
  render: () => (
    <InputGroup className="max-w-[20rem]">
      <InputGroupInput readOnly defaultValue="https://pottery.shop/t/8F2KQ" aria-label={sample({ en: "Tracking link", ko: "배송 조회 링크" })} />
      <InputGroupAddon>
        <Button variant="ghost" size="sm">
          {sample({ en: "Copy", ko: "복사" })}
        </Button>
      </InputGroupAddon>
    </InputGroup>
  ),
};

export const FocusVisible = {
  render: () => (
    <InputGroup className="max-w-[20rem]">
      <InputGroupAddon>
        <SearchIcon size={16} aria-hidden />
      </InputGroupAddon>
      <InputGroupInput placeholder={sample({ en: "Search orders", ko: "주문 검색" })} aria-label={sample({ en: "Search orders", ko: "주문 검색" })} autoFocus />
    </InputGroup>
  ),
};
