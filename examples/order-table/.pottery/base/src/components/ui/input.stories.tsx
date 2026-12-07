import { Input } from "@/components/ui/input";

export default {
  title: "Components/Input",
  component: Input,
  args: { placeholder: "주문번호 검색", "aria-label": "검색" },
};

export const Default = {};
export const Filled = { args: { defaultValue: "ORD-20261207-0012" } };
export const Disabled = { args: { disabled: true } };
