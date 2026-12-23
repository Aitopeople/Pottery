import { useId, useLayoutEffect, useRef } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useFormat } from "@/components/ui/pottery-provider";
import { HStack } from "@/components/ui/stack";

export interface BulkResultProps {
  /** `success`: every row moved. `warning`: some did. `danger`: none did, or the request itself failed. */
  tone: "success" | "warning" | "danger";
  /** What happened, in numbers and words: "Moved 3 of 5 requests to Collecting. 2 couldn't be moved". */
  title: string;
  /** What to do next, when something failed. */
  description?: string;
  /** The rows that did not move, each with the server's reason, named by the row's number. */
  failures?: { id: string; reason: string }[];
  /** Try the failed rows again. Left out when every row moved. */
  onRetry?: () => void;
  /** The retry is running. */
  retrying?: boolean;
  onDismiss: () => void;
}

/**
 * What a bulk move did, above the list: how many moved, and which did not and why, by the row's own number.
 * The rows that failed stay selected, so Try again moves exactly those; the ones that moved have left this
 * stage. A partial failure is never reported as success, and never as a bare error with no rows named.
 */
export function BulkResult({ tone, title, description, failures = [], onRetry, retrying, onDismiss }: BulkResultProps) {
  const f = useFormat();
  const titleId = useId();
  const action = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    // The initiating action may be disabled or gone. Leave anyone who moved on where they are.
    const current = document.activeElement;
    const panel = action.current?.closest('[role="tabpanel"]');
    if (!retrying && (current === document.body || (current?.hasAttribute("data-bulk-move") && panel?.contains(current)))) {
      action.current?.focus();
    }
  }, [retrying, title]);
  return (
    <Alert tone={tone} aria-labelledby={titleId}>
      <AlertTitle id={titleId}>{title}</AlertTitle>
      {description && <AlertDescription>{description}</AlertDescription>}
      {failures.length > 0 && (
        <ul className="mt-xs flex list-disc flex-col gap-3xs ps-md text-body-sm">
          {failures.map((failure) => (
            <li key={failure.id}>
              <span className="font-mono wrap-anywhere">{failure.id}</span>: <span className="break-keep wrap-break-word">{failure.reason}</span>
            </li>
          ))}
        </ul>
      )}
      <HStack gap="xs" wrap className="mt-xs">
        {onRetry && (
          <Button ref={action} variant="secondary" size="sm" onClick={onRetry} loading={retrying}>
            {f.text({ en: "Try again", ko: "다시 시도" })}
          </Button>
        )}
        <Button ref={onRetry ? undefined : action} variant="ghost" size="sm" onClick={onDismiss} disabled={retrying}>
          {f.text({ en: "Dismiss", ko: "닫기" })}
        </Button>
      </HStack>
    </Alert>
  );
}
