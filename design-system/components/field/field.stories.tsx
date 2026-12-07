import { Field, FieldControl, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";

export default {
  title: "Forms/Field",
  component: Field,
};

export const Default = {
  render: () => (
    <Field className="max-w-[20rem]">
      <FieldLabel>받는 분 연락처</FieldLabel>
      <FieldControl required placeholder="010-0000-0000" />
      <FieldDescription>배송 기사에게만 공개된다</FieldDescription>
      <FieldError>연락처를 입력한다</FieldError>
    </Field>
  ),
};
