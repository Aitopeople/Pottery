import { useId } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useFormat } from "@/components/ui/pottery-provider";

export interface ListErrorProps {
  /** What did not load, as a sentence that names the records. */
  title: string;
  /** Why, when it is known, and what to do next. */
  description: string;
  onRetry: () => void;
}

/**
 * In place of the table when the records could not be loaded: what happened, and Retry. The toolbar stays,
 * so a person can still change the search while they wait. Never a blank table or a bare error code.
 */
export function ListError({ title, description, onRetry }: ListErrorProps) {
  const f = useFormat();
  const titleId = useId();
  return (
    <Alert tone="danger" aria-labelledby={titleId}>
      <AlertTitle id={titleId}>{title}</AlertTitle>
      <AlertDescription>{description}</AlertDescription>
      <div className="mt-xs">
        <Button variant="secondary" size="sm" onClick={onRetry}>
          {f.text({ en: "Try again", ko: "다시 시도" })}
        </Button>
      </div>
    </Alert>
  );
}
