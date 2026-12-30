import type * as React from "react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { useLabels } from "@/components/ui/pottery-provider";

const text = {
  en: { edit: "Edit", finish: "Finish editing", restore: "Restore original", generate: "Generate with AI",
    regenerate: "Regenerate", stop: "Stop", accept: "Use suggestion", dismiss: "Discard" },
  ko: { edit: "수정", finish: "편집 마치기", restore: "원본 복원", generate: "AI로 생성",
    regenerate: "다시 생성", stop: "생성 중지", accept: "새 제안 적용", dismiss: "제안 버리기" },
};

export interface AIRevisionAction extends Omit<ButtonProps, "type" | "children" | "onClick"> {
  action: keyof typeof text.en;
  onClick: NonNullable<ButtonProps["onClick"]>;
  icon?: React.ReactNode;
  label?: string;
}

export interface AIRevisionActionsProps {
  actions: readonly (AIRevisionAction | false | null | undefined)[];
  disabled?: boolean;
}

/** The caller chooses available commands, order, grouping and approval policy. */
export function AIRevisionActions({ actions, disabled }: AIRevisionActionsProps) {
  const labels = useLabels(text);
  return <>{actions.map(item => {
    if (!item) return null;
    const { action, icon, label, ...props } = item;
    return <Button key={props.id ?? action} size="sm" variant="ghost" {...props}
      type="button" disabled={disabled || props.disabled} data-action={action}>
      {icon != null && <span aria-hidden="true">{icon}</span>}{label?.trim() || labels[action]}
    </Button>;
  })}</>;
}
