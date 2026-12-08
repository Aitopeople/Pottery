import * as React from "react";
import { cn } from "@/lib/utils";

const defaultLabels = {
  uploading: (progress: number) => `Uploading ${progress}%`,
  remove: (name: string) => `Remove ${name}`,
};

export interface AttachmentProps {
  name: string;
  size?: string;
  /** 0–100 while uploading. */
  progress?: number;
  onRemove?: () => void;
  /** Focus the remove button on mount. */
  autoFocus?: boolean;
  /** Built-in text, English by default. Pass only the entries to change, e.g. in your product's language. */
  labels?: Partial<typeof defaultLabels>;
  className?: string;
}

export function Attachment({ name, size, progress, onRemove, autoFocus, labels, className }: AttachmentProps) {
  const l = { ...defaultLabels, ...labels };
  const ext = name.split(".").pop()?.toUpperCase().slice(0, 4) ?? "";
  const uploading = progress !== undefined && progress < 100;
  return (
    <div data-slot="attachment" className={cn("relative flex w-[16rem] items-center gap-sm overflow-hidden rounded-md border border-line bg-surface p-sm", className)}>
      <span className="flex size-(--spacing-control-md) shrink-0 items-center justify-center rounded-sm bg-primary-subtle text-label-sm font-semibold text-primary-fg">{ext}</span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-body-sm font-medium text-fg">{name}</span>
        <span className="text-label-sm text-fg-subtle">{uploading ? l.uploading(progress) : size}</span>
      </span>
      {onRemove && (
        <button type="button" onClick={onRemove} autoFocus={autoFocus} aria-label={l.remove(name)} className={"flex rounded-sm p-2xs text-fg-subtle hover:text-fg " + "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"}>
          <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="m3 3 6 6M9 3l-6 6" strokeLinecap="round" />
          </svg>
        </button>
      )}
      {uploading && <span className="absolute bottom-0 left-0 h-[2px] bg-primary transition-[width]" style={{ width: progress + "%" }} />}
    </div>
  );
}
