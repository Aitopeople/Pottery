import { Field, FieldControl, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { sample } from "@/lib/sample";

export default {
  title: "Forms/Field",
  component: Field,
};

export const Default = {
  render: () => (
    <Field className="max-w-[20rem]">
      <FieldLabel>{sample({ en: "Recipient phone", ko: "받는 분 연락처" })}</FieldLabel>
      <FieldControl required placeholder={sample({ en: "(555) 000-0000", ko: "010-0000-0000" })} />
      <FieldDescription>{sample({ en: "Only shared with the delivery driver", ko: "배송 기사에게만 공개된다" })}</FieldDescription>
      <FieldError>{sample({ en: "Enter a phone number", ko: "연락처를 입력한다" })}</FieldError>
    </Field>
  ),
};
