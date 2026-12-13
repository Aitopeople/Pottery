import { Field, FieldError, FieldLabel } from "@/components/ui/field";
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
