import { type ReactNode, useId } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

/** One thing that needs doing: what happened or will happen, when, and the buttons that act on it. */
export interface Notice {
  id: string;
  /** `danger` for money not taken, `warning` for a limit passed or a plan ending, `info` for what is coming. */
  tone: "danger" | "warning" | "info";
  title: string;
  description: string;
  /** Buttons; none for someone who may not act, whom the page tells whom to ask. */
  actions?: ReactNode;
}

export interface BillingNoticeProps {
  /** Most urgent first. An empty list renders nothing. */
  notices: Notice[];
}

export const actionRow = "flex flex-wrap items-center gap-xs";

// The alert's icon can occupy its own line in a narrow card.
export const errorFits =
  "wrap-anywhere [&_[data-slot=alert]]:flex-wrap [&_[data-slot=alert]>div]:min-w-0 [&_[data-slot=alert]>div]:flex-[1_1_12rem]";

function NoticeAlert({ notice }: { notice: Notice }) {
  const titleId = useId();
  return (
    // The alert's text column may shrink below its longest word's line, so a long sentence never pushes it wider.
    <Alert tone={notice.tone} aria-labelledby={titleId} className="[&>div]:min-w-0">
      <AlertTitle id={titleId} className="break-keep">
        {notice.title}
      </AlertTitle>
      <AlertDescription className="break-keep">{notice.description}</AlertDescription>
      {notice.actions && <div className={`mt-xs ${actionRow}`}>{notice.actions}</div>}
    </Alert>
  );
}

/**
 * What needs doing, above everything else: a payment that failed, a limit passed, a trial or a plan about to
 * end. Each says what happens and when, in words, with the buttons that act on it. Only shown when there is
 * something to do; the numbers below never hide it.
 */
export function BillingNotice({ notices }: BillingNoticeProps) {
  if (notices.length === 0) return null;
  return (
    <div className="flex flex-col gap-sm">
      {notices.map((n) => (
        <NoticeAlert key={n.id} notice={n} />
      ))}
    </div>
  );
}
