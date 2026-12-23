import { Alert, AlertDescription } from "@/components/ui/alert";
import { useFormat } from "@/components/ui/pottery-provider";
import { authMessages } from "./navigation";
import type { AuthReason } from "./types";

export function AuthNotice({ reason }: { reason: AuthReason | "expired-link" | "authenticated" }) {
  const f = useFormat();
  const words = authMessages(f);
  const message = {
    "session-expired": words.session, "signed-out": words.signedOut, "password-changed": words.changed,
    "expired-link": words.expired, authenticated: words.signedIn,
  }[reason];
  return <Alert tone={reason === "expired-link" ? "warning" : "info"} aria-label={message}><AlertDescription>{message}</AlertDescription></Alert>;
}
