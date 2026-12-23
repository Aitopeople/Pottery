import { LockKeyhole } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { PageShell } from "@/components/ui/page-shell";
import { useFormat } from "@/components/ui/pottery-provider";
import { contentIn } from "./content";
import { AuthLinks } from "./parts/AuthLinks";
import { AuthNotice } from "./parts/AuthNotice";
import { CodeForm } from "./parts/CodeForm";
import { ForgotForm } from "./parts/ForgotForm";
import { authTitles } from "./parts/navigation";
import { ProviderButtons } from "./parts/ProviderButtons";
import { ResetForm } from "./parts/ResetForm";
import { SignInForm } from "./parts/SignInForm";
import type { AuthContent, AuthKind, AuthReason, AuthServices } from "./parts/types";

export interface AuthPageProps extends AuthServices {
  kind: AuthKind;
  content?: AuthContent;
  reason?: AuthReason;
  link?: "valid" | "expired";
}

/** A new entry from the product discards credentials and outcomes from the previous entry. */
export function AuthPage(props: AuthPageProps) {
  return <AuthScreen key={JSON.stringify([props.kind, props.reason, props.link])} {...props} />;
}

function AuthScreen({ kind: entry, reason: initialReason, link, content: given, signIn, requestReset, setPassword, verifyCode, resendCode }: AuthPageProps) {
  const f = useFormat();
  const content = useMemo(() => given ?? contentIn(f), [given, f]);
  const [kind, setKind] = useState(entry);
  const [reason, setReason] = useState(initialReason);
  const [expired, setExpired] = useState(link === "expired");
  const [done, setDone] = useState(false);
  const heading = useRef<HTMLSpanElement>(null);
  const previous = useRef({ kind, expired, done });
  useEffect(() => {
    const old = previous.current;
    if (old.kind !== kind || old.expired !== expired || old.done !== done) heading.current?.focus();
    previous.current = { kind, expired, done };
  }, [kind, expired, done]);

  function go(next: AuthKind, why?: AuthReason) {
    setKind(next);
    setReason(why);
    setExpired(false);
    setDone(false);
  }
  const expiredLink = kind === "reset-password" && expired;
  return (
    <div className="flex min-h-dvh items-center justify-center bg-surface-subtle px-sm py-lg">
      <div className="w-full min-w-0 max-w-[29rem] rounded-lg bg-surface-raised shadow-sm">
        <PageShell width="narrow"
          title={<span className="flex flex-col items-start gap-md" ref={heading} tabIndex={-1}><span className="rounded-lg bg-primary-subtle p-sm text-primary-fg"><LockKeyhole aria-hidden /></span>{authTitles(f)[kind]}</span>} description={content.product.name}>
          <div className="flex min-w-0 flex-col gap-md wrap-anywhere">
            {done ? (
              <>
                <AuthNotice reason="authenticated" />
                <Button nativeButton={false} role="link" render={<a href={content.product.home.href} />}>{content.product.home.label}</Button>
              </>
            ) : (
              <>
                {kind === "sign-in" && reason && <AuthNotice reason={reason} />}
                {expiredLink && <AuthNotice reason="expired-link" />}
                {kind === "sign-in" && (
                  <>
                    <SignInForm content={content} signIn={signIn} onSuccess={() => setDone(true)} onNeedsCode={() => go("verify-code")} />
                    <ProviderButtons providers={content.providers} />
                  </>
                )}
                {kind === "forgot-password" && <ForgotForm content={content} requestReset={requestReset} />}
                {kind === "reset-password" && !expiredLink && <ResetForm content={content} setPassword={setPassword} onExpired={() => setExpired(true)} onSuccess={() => go("sign-in", "password-changed")} />}
                {kind === "verify-code" && <CodeForm content={content} verifyCode={verifyCode} resendCode={resendCode} onSuccess={() => setDone(true)} />}
                <AuthLinks kind={kind} content={content} go={go} expired={expiredLink} />
              </>
            )}
          </div>
        </PageShell>
      </div>
    </div>
  );
}
