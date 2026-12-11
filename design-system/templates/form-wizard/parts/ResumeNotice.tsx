import { useId } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { resumedBody, resumedTitle, startOverLabel } from "./words";

export interface ResumeNoticeProps {
  /** When the draft was saved. */
  savedAt: Date;
  /** The title of the step people carry on from. */
  step: string;
  /** Throw the draft's values away here and start from the first step. */
  onStartOver: () => void;
}

/**
 * Above the steps when a saved draft was resumed: that this is a draft, from when, which step it carries on from,
 * and a way to start over instead. It stays until people leave the page or start over, so it never vanishes
 * before it is read.
 */
export function ResumeNotice({ savedAt, step, onStartOver }: ResumeNoticeProps) {
  const titleId = useId();
  return (
    <Alert tone="info" aria-labelledby={titleId}>
      <AlertTitle id={titleId}>{resumedTitle()}</AlertTitle>
      <AlertDescription>{resumedBody(savedAt, step)}</AlertDescription>
      <div className="mt-xs">
        <Button variant="secondary" size="sm" onClick={onStartOver}>
          {startOverLabel()}
        </Button>
      </div>
    </Alert>
  );
}
