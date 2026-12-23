import { Button } from "@/components/ui/button";
import { useFormat } from "@/components/ui/pottery-provider";
import { authMessages } from "./navigation";
import type { AuthContent } from "./types";

export function ProviderButtons({ providers }: Pick<AuthContent, "providers">) {
  const f = useFormat();
  if (!providers.length) return null;
  return (
    <div role="group" aria-label={authMessages(f).providers} className="flex flex-wrap gap-sm">
      {providers.map(({ id, href, label }) => <Button key={id} variant="secondary" nativeButton={false} role="link" render={<a href={href} />}>{label}</Button>)}
    </div>
  );
}
