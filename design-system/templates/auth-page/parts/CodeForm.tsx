import * as React from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { InputOTP } from "@/components/ui/input-otp";
import { useFormat } from "@/components/ui/pottery-provider";
import { formClass, FormFeedback, useAuthRequest } from "./FormFeedback";
import { formWords } from "./formWords";
import type { AuthContent, AuthServices } from "./types";

interface CodeFormProps {
  content: AuthContent;
  verifyCode: AuthServices["verifyCode"];
  resendCode: AuthServices["resendCode"];
  onSuccess: () => void;
}

export function CodeForm({ content, verifyCode, resendCode, onSuccess }: CodeFormProps) {
  const f = useFormat();
  const words = formWords(f);
  const request = useAuthRequest();
  const id = React.useId();
  const [code, setCode] = React.useState("");
  const [incomplete, setIncomplete] = React.useState(false);
  const [resending, setResending] = React.useState(false);
  const [nextSend, setNextSend] = React.useState(0);
  const [now, setNow] = React.useState(Date.now);
  const seconds = Math.max(0, Math.ceil((nextSend - now) / 1000));

  React.useEffect(() => {
    if (!seconds) return;
    // Re-read wall time when this tab wakes after being in the background.
    const timer = window.setTimeout(() => setNow(Date.now()), Math.max(1, nextSend - Date.now() - (seconds - 1) * 1000));
    return () => window.clearTimeout(timer);
  }, [nextSend, seconds, now]);

  function waitUntil(time: number) {
    // eslint-disable-next-line react-hooks/purity -- runs when an answer arrives, never in render
    setNow(Date.now());
    setNextSend(time);
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (request.pending) return;
    if (code.length !== content.code.length) {
      request.setMessage(null);
      setIncomplete(true);
      document.getElementById(id)?.focus();
      return;
    }
    setResending(false);
    void request.run(() => verifyCode(code), (result) => {
      switch (result.status) {
        case "ok": onSuccess(); break;
        case "expired": request.setMessage({ title: words.expiredCode }); break;
        case "invalid":
          request.setMessage({ title: words.invalidCode, description: result.attemptsLeft != null ? words.attemptsLeft(result.attemptsLeft) : undefined });
          break;
        case "locked":
          request.setMessage({ title: words.locked, description: result.until ? words.retryAt(result.until) : content.lockout });
          break;
      }
    });
  }
  function resend() {
    // eslint-disable-next-line react-hooks/purity -- runs on a press, never in render
    if (request.pending || Date.now() < nextSend) return;
    setResending(true);
    void request.run(resendCode, (result) => {
      if (result.status === "sent") {
        setCode("");
        setIncomplete(false);
        waitUntil(Date.now() + 1000 * result.retryAfter);
        request.setMessage({ title: words.resent, success: true });
      } else {
        if (result.until) waitUntil(result.until.getTime());
        request.setMessage({ title: words.rateLimited, description: result.until && words.retryAt(result.until) });
      }
    });
  }

  return (
    <form noValidate className={formClass} onSubmit={submit}>
      <FormFeedback message={request.message} />
      <Field name="code" invalid={incomplete} disabled={request.pending} className="min-w-0 wrap-anywhere">
        <FieldLabel htmlFor={id}>{words.code}</FieldLabel>
        <FieldDescription>{words.codeHelp(content.code.destination, content.code.expiresMinutes)}</FieldDescription>
        <div className="[&>[data-slot=input-otp]]:flex-wrap [&>[data-slot=input-otp]>input]:min-w-0">
          <InputOTP id={id} length={content.code.length} value={code} labels={{ slot: words.digit }}
            onValueChange={(next) => { setCode(next); setIncomplete(false); }} />
        </div>
        {incomplete && <FieldError match role="alert">{words.codeLength(content.code.length)}</FieldError>}
      </Field>
      <Button type="submit" disabled={request.pending}>{request.pending && !resending ? words.verifying : words.verifyCode}</Button>
      <Button type="button" variant="secondary" disabled={request.pending || seconds > 0} onClick={resend}>
        {request.pending && resending ? words.sending : words.resendCode}
      </Button>
      {seconds > 0 && <p className="text-body-sm text-fg-subtle">{words.resendWait(seconds)}</p>}
    </form>
  );
}
