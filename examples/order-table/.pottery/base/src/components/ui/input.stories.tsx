import { Input } from "@/components/ui/input";
import { sample } from "@/lib/sample";

export default {
  title: "Forms/Input",
  component: Input,
  args: { placeholder: sample({ en: "Search by order number", ko: "주문번호 검색" }), "aria-label": sample({ en: "Search", ko: "검색" }) },
};

export const Default = {};
export const Filled = { args: { defaultValue: "ORD-20261207-0012" } };
export const Disabled = { args: { disabled: true } };
