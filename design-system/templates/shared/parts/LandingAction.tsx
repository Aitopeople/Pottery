import { Button, type ButtonProps } from "@/components/ui/button";
import type { LandingLink } from "./landing";

/** A link that looks like the page's action. */
export function LandingAction({ to, ...props }: { to: LandingLink } & Pick<ButtonProps, "variant" | "size" | "className">) {
  return (
    <Button nativeButton={false} role="link" render={<a href={to.href} />} {...props}>
      {to.label}
    </Button>
  );
}
