import { Field, FieldError, FieldLabel } from "@/components/ui/field";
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
export const Invalid = {
  render: () => (
    <Field invalid className="max-w-[20rem]">
      <FieldLabel>{sample({ en: "Order number", ko: "주문번호" })}</FieldLabel>
      <Input defaultValue="ORD-2026" />
      <FieldError match>{sample({ en: "Enter a 16-character order number that starts with ORD-", ko: "주문번호는 ORD-로 시작하는 16자리로 입력한다" })}</FieldError>
    </Field>
  ),
};
export const FocusVisible = { args: { autoFocus: true } };
