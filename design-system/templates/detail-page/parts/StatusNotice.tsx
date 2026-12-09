import { useId } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export interface StatusNoticeProps {
  title: string;
  /** What the state means for the record and what it blocks, in one or two sentences. */
  description: string;
  tone: "neutral" | "success" | "info" | "warning" | "danger";
}

const ALERT_TONE = { neutral: "info", info: "info", success: "success", warning: "warning", danger: "danger" } as const;

/**
 * Above the sections, while the record is in a state that changes what can be done with it (dormant,
 * suspended, closed): what that state means. It is part of the page, not news, so it is a status that screen
 * readers find in the page rather than an alert read out on arrival.
 */
export function StatusNotice({ title, description, tone }: StatusNoticeProps) {
  const titleId = useId();
  return (
    <Alert tone={ALERT_TONE[tone]} role="status" aria-labelledby={titleId}>
      <AlertTitle id={titleId}>{title}</AlertTitle>
      <AlertDescription>{description}</AlertDescription>
    </Alert>
  );
}
