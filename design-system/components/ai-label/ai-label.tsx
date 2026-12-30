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
  icons?: Partial<Record<keyof typeof text.en, React.ReactNode>>;
  size?: "sm" | "md";
  emphasis?: "subtle" | "highlight";
  motion?: "none" | "spin";
  unstyled?: boolean;
}

/** Attribution only. The owner decides which part of the content it describes. */
export function AILabel({ stage = "generated", label, icon, icons, size = "sm",
  emphasis = stage === "edited" ? "subtle" : "highlight", motion = "none",
  unstyled, className, ...props }: AILabelProps) {
  const labels = useLabels(text);
  const mark = icon === undefined ? icons?.[stage] : icon;
  return <span {...props} data-slot="ai-label" data-stage={stage}
    className={cn(!unstyled && "inline-flex max-w-full items-center rounded-sm wrap-anywhere",
      !unstyled && (size === "sm" ? "gap-3xs px-2xs py-3xs text-label-sm" : "gap-2xs px-xs py-2xs text-body-sm"),
      !unstyled && (emphasis === "subtle" ? "text-fg-subtle" : "bg-primary-subtle text-primary-fg"), className)}>
    {mark != null && mark !== false && <span aria-hidden="true"
      className={cn(!unstyled && "inline-flex shrink-0",
        !unstyled && motion === "spin" && stage === "generating" && "motion-safe:animate-spin")}>{mark}</span>}
    {label?.trim() || labels[stage]}
  </span>;
}
