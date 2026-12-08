import { Button } from "@/components/ui/button";
import { Field, FieldControl, FieldError, FieldLabel } from "@/components/ui/field";
import { Form } from "@/components/ui/form";
import { sample } from "@/lib/sample";

export default {
  title: "Forms/Form",
  component: Form,
};

export const Default = {
  render: () => (
    <Form className="max-w-[24rem]" onSubmit={(e) => e.preventDefault()}>
      <Field name="email">
        <FieldLabel>{sample({ en: "Contact email", ko: "담당자 이메일" })}</FieldLabel>
        <FieldControl type="email" required placeholder="name@company.com" />
        <FieldError />
      </Field>
      <Button type="submit">{sample({ en: "Save", ko: "저장" })}</Button>
    </Form>
  ),
};

export const Invalid = {
  render: () => (
    <Form className="max-w-[24rem]" errors={{ email: sample({ en: "This email is already used by another contact. Enter a different email", ko: "이미 다른 담당자가 쓰는 이메일이다. 다른 이메일을 입력한다" }) }} onSubmit={(e) => e.preventDefault()}>
      <Field name="email">
        <FieldLabel>{sample({ en: "Contact email", ko: "담당자 이메일" })}</FieldLabel>
        <FieldControl type="email" required defaultValue="order@pottery.kr" />
        <FieldError />
      </Field>
      <Button type="submit">{sample({ en: "Save", ko: "저장" })}</Button>
    </Form>
  ),
};
