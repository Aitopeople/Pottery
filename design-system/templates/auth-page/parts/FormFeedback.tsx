import * as React from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { formWords } from "./formWords";
import type { AuthContent } from "./types";

interface Feedback {
  title: string;
  description?: string;
  success?: boolean;
}

export const formClass = "flex min-w-0 flex-col gap-md [&>[data-slot=button]]:h-auto [&>[data-slot=button]]:min-h-control-md [&>[data-slot=button]]:whitespace-normal [&>[data-slot=button]]:py-xs";

export function FormFeedback({ message }: { message: Feedback | null }) {
  return message && (
    <Alert
      tone={message.success ? "success" : "danger"}
      aria-label={message.title}
      data-with-description={message.description ? "" : undefined}
      className="wrap-anywhere data-with-description:grid data-with-description:grid-cols-[minmax(0,1fr)_auto] data-with-description:gap-y-xs data-with-description:[&>div]:contents data-with-description:[&>span]:col-start-2 data-with-description:[&>span]:row-start-1"
    >
      <AlertTitle className="col-start-1 row-start-1">{message.title}</AlertTitle>
      {message.description && <AlertDescription className="col-span-full row-start-2">{message.description}</AlertDescription>}
    </Alert>
  );
}

/** A second submit cannot start before React has rendered the pending state. Leaving a form retires its response. */
export function useAuthRequest() {
  const mounted = React.useRef(false);
  const inFlight = React.useRef(false);
  const [pending, setPending] = React.useState(false);
  const [message, setMessage] = React.useState<Feedback | null>(null);
  React.useLayoutEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  async function run<T>(request: () => Promise<T>, receive: (result: T) => void) {
    if (inFlight.current) return;
    inFlight.current = true;
    setPending(true);
    setMessage(null);
    try {
      const result = await request();
      if (mounted.current) receive(result);
    } catch {
      if (mounted.current) setMessage({ title: formWords().networkError });
    } finally {
      inFlight.current = false;
      if (mounted.current) setPending(false);
    }
  }
  return { pending, message, setMessage, run };
}

export function useIdentifier() {
  const ref = React.useRef<HTMLInputElement>(null);
  const [value, setValue] = React.useState("");
  const [error, setError] = React.useState("");
  function validate() {
    const words = formWords();
    const next = !value.trim() ? words.identifierRequired : ref.current?.validity.typeMismatch ? words.invalidEmail : "";
    setError(next);
    if (next) ref.current?.focus();
    return !next;
  }
  return { ref, value, error, validate, change: (next: string) => { setValue(next); setError(""); } };
}

export function IdentifierField({ identifier, field, pending }: {
  identifier: AuthContent["identifier"]; field: ReturnType<typeof useIdentifier>; pending: boolean;
}) {
  return (
    <Field name="identifier" invalid={Boolean(field.error)} disabled={pending}>
      <FieldLabel>{identifier.label}</FieldLabel>
      <Input ref={field.ref} type={identifier.type} autoComplete="username" autoCapitalize="none" spellCheck={false}
        required value={field.value} onValueChange={field.change} />
      {field.error && <FieldError match role="alert" aria-label={field.error}>{field.error}</FieldError>}
    </Field>
  );
}
