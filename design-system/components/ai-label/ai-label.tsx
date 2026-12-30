import type * as React from "react";
import { useLabels } from "@/components/ui/pottery-provider";
import { cn } from "@/lib/utils";

const text = {
  en: { generated: "AI-generated", assisted: "AI-assisted", edited: "Edited AI draft", generating: "AI generating" },
  ko: { generated: "AI 생성", assisted: "AI 도움", edited: "AI 초안 수정됨", generating: "AI 생성 중" },
};

export interface AILabelProps extends Omit<React.ComponentPropsWithoutRef<"span">, "children"> {
  stage?: keyof typeof text.en;
  label?: string;
  icon?: React.ReactNode;
  unstyled?: boolean;
}

/** Attribution only. The owner decides which part of the content it describes. */
export function AILabel({ stage = "generated", label, icon, unstyled, className, ...props }: AILabelProps) {
  const labels = useLabels(text);
  return <span {...props} data-slot="ai-label" data-stage={stage}
    className={cn(!unstyled && "inline-flex max-w-full items-center gap-3xs rounded-sm px-2xs py-3xs text-label-sm wrap-anywhere",
      !unstyled && (stage === "edited" ? "text-fg-subtle" : "bg-primary-subtle text-primary-fg"), className)}>
    {icon != null && <span aria-hidden="true">{icon}</span>}{label?.trim() || labels[stage]}
  </span>;
}
