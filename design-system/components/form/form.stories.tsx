import { Button } from "@/components/ui/button";
import { Field, FieldControl, FieldError, FieldLabel } from "@/components/ui/field";
import { Form } from "@/components/ui/form";
import { sample } from "@/lib/sample";

export default {
  title: "Forms/Form",
  component: Form,
};

export const Default = {
  keyboardFlow: () => {
    const email = { role: "textbox", name: sample({ en: "Contact email", ko: "담당자 이메일" }) };
    return [
      { press: "Tab" }, { expectFocus: email },
      { press: "Tab" }, { press: "Enter" }, { expectFocus: email },
    ];
  },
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
    <Form className="max-w-[24rem]" errors={{ email: sample({ en: "This email is already used by another contact. Enter a different email", ko: "이미 등록된 이메일이에요. 다른 이메일을 입력해 주세요." }) }} onSubmit={(e) => e.preventDefault()}>
      <Field name="email">
        <FieldLabel>{sample({ en: "Contact email", ko: "담당자 이메일" })}</FieldLabel>
        <FieldControl type="email" required defaultValue="alex@example.com" />
        <FieldError />
      </Field>
      <Button type="submit">{sample({ en: "Save", ko: "저장" })}</Button>
    </Form>
  ),
};
