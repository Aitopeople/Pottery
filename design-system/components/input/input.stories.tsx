import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { sample } from "@/lib/sample";

export default {
  title: "Forms/Input",
  component: Input,
  argTypes: { controlSize: { options: ["sm", "md", "lg"] } },
  args: { controlSize: "md", disabled: false, readOnly: false, "aria-invalid": false, placeholder: sample({ en: "Search by name", ko: "이름으로 검색" }), "aria-label": sample({ en: "Search", ko: "검색" }) },
};

export const Default = {};
export const Filled = { args: { defaultValue: sample({ en: "Olivia Park", ko: "김하늘" }) } };
export const ReadOnly = { args: { readOnly: true, defaultValue: sample({ en: "Olivia Park", ko: "김하늘" }) } };
export const Disabled = { args: { disabled: true } };
export const Invalid = {
  render: () => (
    <Field invalid className="max-w-[20rem]">
      <FieldLabel>{sample({ en: "Email", ko: "이메일" })}</FieldLabel>
      <Input defaultValue="olivia@" />
      <FieldError match>{sample({ en: "Enter a full email address", ko: "이메일 주소를 끝까지 입력해 주세요" })}</FieldError>
    </Field>
  ),
};
export const FocusVisible = { args: { autoFocus: true } };

const numberLabel = () => sample({ en: "Order number", ko: "주문번호" });
export const FieldSizes = {
  tags: ["density-aware", "reflow"],
  render: () => (
    <div className="flex max-w-(--container-sm) flex-col gap-sm">
      <Field>
        <FieldLabel>{numberLabel()}</FieldLabel>
        <Input controlSize="sm" defaultValue="ORD-20261214-SEOUL-RETAIL-0045" />
        <FieldDescription>{sample({ en: "Include the letters and hyphens.", ko: "영문과 하이픈을 포함해 입력해 주세요." })}</FieldDescription>
      </Field>
      <Field>
        <FieldLabel>{sample({ en: "Recipient", ko: "받는 분" })}</FieldLabel>
        <Input autoComplete="name" />
      </Field>
      <Field>
        <FieldLabel>{sample({ en: "Delivery instructions", ko: "배송 요청사항" })}</FieldLabel>
        <Input controlSize="lg" />
      </Field>
    </div>
  ),
  keyboardFlow: () => [
    { press: "Tab" }, { expectFocus: { role: "textbox", name: numberLabel() } },
    { press: "Tab" }, { expectFocus: { role: "textbox", name: sample({ en: "Recipient", ko: "받는 분" }) } },
    { press: "Shift+Tab" }, { expectFocus: { role: "textbox", name: numberLabel() } },
  ],
};
