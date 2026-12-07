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
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
            <circle cx="7" cy="7" r="4.5" />
            <path d="m10.5 10.5 3 3" strokeLinecap="round" />
          </svg>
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
