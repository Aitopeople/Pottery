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

export const FocusVisible = {
  render: () => (
    <Field className="max-w-[20rem]">
      <FieldLabel>{sample({ en: "Recipient phone", ko: "받는 분 연락처" })}</FieldLabel>
      <FieldControl autoFocus placeholder={sample({ en: "(555) 000-0000", ko: "010-0000-0000" })} />
    </Field>
  ),
};

export const Disabled = {
  render: () => (
    <Field disabled className="max-w-[20rem]">
      <FieldLabel>{sample({ en: "Order number", ko: "주문번호" })}</FieldLabel>
      <FieldControl defaultValue="ORD-1207-0004" />
      <FieldDescription>{sample({ en: "The order number can't be changed", ko: "주문번호는 바꿀 수 없다" })}</FieldDescription>
    </Field>
  ),
};

export const Invalid = {
  render: () => (
    <Field invalid className="max-w-[20rem]">
      <FieldLabel>{sample({ en: "Recipient phone", ko: "받는 분 연락처" })}</FieldLabel>
      <FieldControl defaultValue={sample({ en: "(555) 01", ko: "010-12" })} />
      <FieldError match>{sample({ en: "Enter the phone number as (555) 000-0000", ko: "연락처를 010-0000-0000 형식으로 입력한다" })}</FieldError>
    </Field>
  ),
};
