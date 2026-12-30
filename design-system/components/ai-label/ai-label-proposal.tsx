import type * as React from "react";
import { useLabels } from "@/components/ui/pottery-provider";
import { cn } from "@/lib/utils";

const text = {
  en: { pending: "Generating…", ready: "New suggestion", failed: "Generation failed. Try again." },
  ko: { pending: "작성하고 있어요…", ready: "새 제안", failed: "생성하지 못했어요. 다시 시도하세요." },
};

export interface AIProposalProps extends React.ComponentProps<"div"> {
  revision: {
    generating: boolean;
    candidate?: { value: React.ReactNode };
    failed?: boolean;
    partial?: React.ReactNode;
  };
  heading?: React.ReactNode;
  labels?: Partial<typeof text.en>;
}

/** A preview only. Review controls are available once a candidate has arrived. */
export function AIProposal({ revision, heading, labels, children, className, ...props }: AIProposalProps) {
  const l = useLabels(text, labels);
  const { generating, candidate, failed, partial } = revision;
  if (!generating && !failed && !candidate) return null;
  const phase = generating ? "pending" : failed ? "failed" : "ready";
  return <div {...props} data-slot="ai-proposal" data-phase={phase}
    className={cn("min-w-0 wrap-anywhere", className)}>
    {phase === "failed" ? <p role="alert">{l.failed}</p> : <>
      {heading ?? <strong>{generating ? l.pending : l.ready}</strong>}
      <div data-slot="ai-proposal-content" aria-busy={generating} className="whitespace-pre-wrap">
        {generating ? partial ?? (heading != null ? l.pending : null) : candidate?.value}
      </div>
      {phase === "ready" && children}
    </>}
  </div>;
}
