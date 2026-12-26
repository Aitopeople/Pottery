import * as React from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { PasswordField } from "@/components/ui/password-field";
import { useFormat } from "@/components/ui/pottery-provider";
import { formClass, FormFeedback, IdentifierField, useAuthRequest, useIdentifier } from "./FormFeedback";
import { formWords } from "./formWords";
import type { AuthContent, AuthServices } from "./types";

interface SignInFormProps {
  content: AuthContent;
  signIn: AuthServices["signIn"];
  onSuccess: () => void;
  onNeedsCode: () => void;
}

export function SignInForm({ content, signIn, onSuccess, onNeedsCode }: SignInFormProps) {
  const f = useFormat();
  const words = formWords(f);
  const identifier = useIdentifier();
  const request = useAuthRequest();
  const passwordRef = React.useRef<HTMLInputElement>(null);
  const [password, setPassword] = React.useState("");
  const [passwordError, setPasswordError] = React.useState(false);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (request.pending) return;
    const identifierValid = identifier.validate();
    setPasswordError(!password);
    if (!identifierValid || !password) {
      request.setMessage(null);
      if (identifierValid) passwordRef.current?.focus();
      return;
    }
    void request.run(() => signIn({ identifier: identifier.value.trim(), password }), (result) => {
      switch (result.status) {
        case "ok": onSuccess(); break;
        case "needs-code": onNeedsCode(); break;
        case "invalid":
          setPassword("");
          request.setMessage({ title: words.invalidCredentials });
          break;
        case "locked":
        case "rate-limited":
          request.setMessage({
            title: result.status === "locked" ? words.locked : words.rateLimited,
            description: result.until ? words.retryAt(result.until) : result.status === "locked" ? content.lockout : undefined,
          });
          break;
      }
    });
  }
  return (
    <form noValidate className={formClass} onSubmit={submit}>
      <FormFeedback message={request.message} />
      <IdentifierField field={identifier} identifier={content.identifier} pending={request.pending} />
      <Field name="password" invalid={passwordError} disabled={request.pending}>
        <FieldLabel>{words.password}</FieldLabel>
        <PasswordField ref={passwordRef} required value={password} autoComplete="current-password" labels={words.passwordLabels}
          onChange={(next) => { setPassword(next); setPasswordError(false); }} />
        {passwordError && <FieldError match role="alert" aria-label={words.passwordRequired}>{words.passwordRequired}</FieldError>}
      </Field>
      <Button type="submit" disabled={request.pending}>{request.pending ? words.signingIn : words.signIn}</Button>
    </form>
  );
}
