import * as React from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { PasswordField } from "@/components/ui/password-field";
import { useFormat } from "@/components/ui/pottery-provider";
import { formClass, FormFeedback, useAuthRequest } from "./FormFeedback";
import { formWords } from "./formWords";
import type { AuthContent, AuthServices } from "./types";

interface ResetFormProps {
  content: AuthContent;
  setPassword: AuthServices["setPassword"];
  onSuccess: () => void;
  onExpired: () => void;
}

export function ResetForm({ content, setPassword, onSuccess, onExpired }: ResetFormProps) {
  const f = useFormat();
  const words = formWords(f);
  const request = useAuthRequest();
  const input = React.useRef<HTMLInputElement>(null);
  const [value, setValue] = React.useState("");
  const [error, setError] = React.useState("");

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (request.pending) return;
    const unmet = content.passwordRules.filter((rule) => !rule.test(value));
    if (!value || unmet.length) {
      request.setMessage(null);
      setError(value ? words.weakPassword : words.passwordRequired);
      input.current?.focus();
      return;
    }
    void request.run(() => setPassword(value), (result) => {
      if (result.status === "ok") onSuccess();
      if (result.status === "expired") onExpired();
      if (result.status === "rejected") {
        const rule = content.passwordRules.find((entry) => entry.id === result.rule);
        request.setMessage({ title: words.rejectedPassword, description: rule?.label ?? result.rule });
      }
    });
  }
  return (
    <form noValidate className={formClass} onSubmit={submit}>
      <FormFeedback message={request.message} />
      <Field name="password" invalid={Boolean(error)} disabled={request.pending}>
        <FieldLabel>{words.newPassword}</FieldLabel>
        <PasswordField ref={input} required value={value} autoComplete="new-password" rules={content.passwordRules}
          labels={words.passwordLabels} onChange={(next) => { setValue(next); setError(""); }} />
        {error && <FieldError match role="alert" aria-label={error}>{error}</FieldError>}
      </Field>
      <Button type="submit" disabled={request.pending}>{request.pending ? words.saving : words.setPassword}</Button>
    </form>
  );
}
