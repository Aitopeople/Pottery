import { Badge } from "@/components/ui/badge";

export interface RecordSummaryProps {
  /** The state's words; the tone repeats them in colour, never replaces them. */
  status: { label: string; tone: "neutral" | "success" | "info" | "warning" | "danger" };
  /** The record's identifier as people read it. */
  recordId: string;
  /** The identifier's name for screen readers: "Member ID". */
  recordIdLabel: string;
}

/**
 * Under the h1, the record's state in a Badge and its identifier: the first half of the page's answer,
 * "what state is this record in". Phrasing content only, as it sits in the header's description line.
 */
export function RecordSummary({ status, recordId, recordIdLabel }: RecordSummaryProps) {
  return (
    <span className="inline-flex flex-wrap items-center gap-x-sm gap-y-2xs">
      <Badge tone={status.tone}>{status.label}</Badge>
      <span>
        <span className="sr-only">{recordIdLabel} </span>
        <span className="font-mono">{recordId}</span>
      </span>
    </span>
  );
}
