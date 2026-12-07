import * as React from "react";
import { cn } from "@/lib/utils";

export interface AttachmentProps {
  name: string;
  size?: string;
  /** 0–100 while uploading. */
  progress?: number;
  onRemove?: () => void;
  className?: string;
}

export function Attachment({ name, size, progress, onRemove, className }: AttachmentProps) {
  const ext = name.split(".").pop()?.toUpperCase().slice(0, 4) ?? "";
  const uploading = progress !== undefined && progress < 100;
  return (
    <div data-slot="attachment" className={cn("relative flex w-[16rem] items-center gap-sm overflow-hidden rounded-md border border-line bg-surface p-sm", className)}>
      <span className="flex size-(--spacing-control-md) shrink-0 items-center justify-center rounded-sm bg-primary-subtle text-label-sm font-semibold text-primary">{ext}</span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-body-sm font-medium text-fg">{name}</span>
        <span className="text-label-sm text-fg-subtle">{uploading ? "올리는 중 " + progress + "%" : size}</span>
      </span>
      {onRemove && (
        <button type="button" onClick={onRemove} aria-label={name + " 제거"} className={"rounded-sm px-2xs text-fg-subtle hover:text-fg " + "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"}>
          ✕
        </button>
      )}
      {uploading && <span className="absolute bottom-0 left-0 h-[2px] bg-primary transition-[width]" style={{ width: progress + "%" }} />}
    </div>
  );
}
