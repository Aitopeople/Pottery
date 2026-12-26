import { Button } from "@/components/ui/button";
import { useFormat } from "@/components/ui/pottery-provider";
import { authMessages } from "./navigation";
import type { AuthContent, AuthKind } from "./types";

export function AuthLinks({ kind, content, go, expired }: { kind: AuthKind; content: AuthContent; go: (kind: AuthKind) => void; expired: boolean }) {
  const f = useFormat();
  const words = authMessages(f);
  return (
    <nav aria-label={words.links} className="flex flex-wrap items-center gap-sm">
      {(kind === "sign-in" || expired) && content.kinds.includes("forgot-password") && (
        <Button variant="ghost" onClick={() => go("forgot-password")}>{expired ? words.forgot : words.back}</Button>
      )}
      {kind !== "sign-in" && content.kinds.includes("sign-in") && (
        <Button variant="ghost" onClick={() => go("sign-in")}>{words.signIn}</Button>
      )}
      <Button variant="ghost" nativeButton={false} role="link" render={<a href={content.support.href} />}>{content.support.label}</Button>
    </nav>
  );
}
