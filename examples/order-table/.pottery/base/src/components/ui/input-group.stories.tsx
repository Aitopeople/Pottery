import { SearchIcon } from "lucide-react";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";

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
        <InputGroupInput placeholder="주문 검색" aria-label="주문 검색" />
      </InputGroup>
      <InputGroup>
        <InputGroupInput placeholder="0" aria-label="무게" inputMode="decimal" />
        <InputGroupAddon>kg</InputGroupAddon>
      </InputGroup>
    </div>
  ),
};
