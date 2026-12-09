import { Button } from "@/components/ui/button";
import { HStack } from "@/components/ui/stack";

/** A way out: a link to another page, or something done here (try again, go back). */
export type StatusAction = { label: string; href: string } | { label: string; onClick: () => void };

export interface StatusActionsProps {
  /** The most useful first; it is the one primary button. Two or three in all. */
  actions: StatusAction[];
}

/**
 * Where to go from a page that cannot be shown: the most useful way out as the one primary button, the rest
 * beside it. Places are links (styled as buttons, so they read as the page's actions); retrying or going back
 * is a button. Shared with `detail-page`, whose missing and off-limits states use it.
 */
export function StatusActions({ actions }: StatusActionsProps) {
  return (
    <HStack gap="sm" wrap>
      {actions.map((action, index) => {
        const variant = index === 0 ? "primary" : "secondary";
        return "href" in action ? (
          // Button gives a rendered <a> the button role; a way to another page is announced as the link it is.
          <Button key={action.label} variant={variant} nativeButton={false} role="link" render={<a href={action.href} />}>
            {action.label}
          </Button>
        ) : (
          <Button key={action.label} variant={variant} onClick={action.onClick}>
            {action.label}
          </Button>
        );
      })}
    </HStack>
  );
}
