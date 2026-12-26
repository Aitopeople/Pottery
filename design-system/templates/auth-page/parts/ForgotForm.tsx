import { Button } from "@/components/ui/button";
import { useFormat } from "@/components/ui/pottery-provider";
import { formClass, FormFeedback, IdentifierField, useAuthRequest, useIdentifier } from "./FormFeedback";
import { formWords } from "./formWords";
import type { AuthContent, AuthServices } from "./types";

export function ForgotForm({ content, requestReset }: { content: AuthContent; requestReset: AuthServices["requestReset"] }) {
  const f = useFormat();
  const words = formWords(f);
  const identifier = useIdentifier();
  const request = useAuthRequest();
  if (request.message?.success) return <FormFeedback message={request.message} />;

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (request.pending || !identifier.validate()) return;
    void request.run(() => requestReset(identifier.value.trim()), (result) => {
      if (result.status === "sent") request.setMessage({ title: words.sent, success: true });
      else request.setMessage({ title: words.rateLimited, description: result.until && words.retryAt(result.until) });
    });
  }
  return (
    <form noValidate className={formClass} onSubmit={submit}>
      <FormFeedback message={request.message} />
      <IdentifierField field={identifier} identifier={content.identifier} pending={request.pending} />
      <Button type="submit" disabled={request.pending}>{request.pending ? words.sending : words.sendLink}</Button>
    </form>
  );
}
