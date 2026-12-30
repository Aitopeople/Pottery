import { FileText, X } from "lucide-react";
import { PotteryIcon } from "@/lib/pottery-icons";
import { useLabels } from "@/components/ui/pottery-provider";
import { cn } from "@/lib/utils";

const defaultLabels = {
  retry: "Retry", cancel: "Cancel", pause: "Pause", resume: "Resume",
  uploading: (progress: number) => `Uploading ${progress}%`,
  remove: (name: string) => `Remove ${name}`,
};
const koreanLabels: typeof defaultLabels = {
  retry: "재시도", cancel: "취소", pause: "일시 정지", resume: "재개",
  uploading: (progress) => `올리는 중 ${progress}%`,
  remove: (name) => `${name} 제거`,
};
const allLabels = { en: defaultLabels, ko: koreanLabels };

export interface AttachmentProps {
  name: string;
  size?: string;
  /** 0–100 while uploading. */
  progress?: number;
  status?: React.ReactNode;
  preview?: React.ReactNode;
  onCancel?: () => void;
  onRetry?: () => void;
  onPause?: () => void;
  onResume?: () => void;
  onRemove?: () => void;
  /** Focus the remove button on mount. */
  autoFocus?: boolean;
  /** Built-in text, in the current language. Pass only the entries to change. */
  labels?: Partial<typeof defaultLabels>;
  className?: string;
}

export function Attachment({ name, size, progress, status, preview, onRetry, onCancel, onPause, onResume, onRemove, autoFocus, labels, className }: AttachmentProps) {
  const l = useLabels(allLabels, labels);
  // "README" and ".gitignore" have no extension.
  const dot = name.lastIndexOf(".");
  const ext = dot > 0 ? name.slice(dot + 1).toUpperCase().slice(0, 4) : "";
  const uploading = progress !== undefined && progress < 100;
  return (
    <div data-slot="attachment" className={cn("@container relative flex w-[16rem] flex-wrap max-w-full min-w-0 items-center gap-sm overflow-hidden rounded-md border border-line bg-surface p-sm", className)}>
      {preview ?? <span className="flex min-h-control-md min-w-control-md shrink-0 items-center justify-center rounded-sm bg-primary-subtle text-label-sm font-semibold text-primary-fg">
        {ext || (
          <PotteryIcon name="file" glyph={FileText} />
        )}
      </span>}
      <span className="flex min-w-0 flex-1 flex-col @max-[12rem]:order-last @max-[12rem]:basis-full">
        <span className="wrap-anywhere text-body-sm font-medium text-fg">{name}</span>
        <span className="wrap-anywhere text-label-sm text-fg-subtle">{status ?? (uploading ? l.uploading(progress) : size)}</span>
      </span>
      {([["retry", onRetry], ["pause", onPause], ["resume", onResume], ["cancel", onCancel]] as const).map(([key, action]) =>
        action && <button key={key} type="button" className="min-h-control-sm px-xs text-body-sm underline"
          aria-label={l[key] + " " + name} onClick={action}>{l[key]}</button>)}
      {onRemove && (
        <button type="button" onClick={onRemove} autoFocus={autoFocus} aria-label={l.remove(name)} className={"ms-auto flex size-control-sm shrink-0 items-center justify-center rounded-sm text-fg-subtle hover:text-fg " + "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"}>
          <PotteryIcon name="close" glyph={X} size="sm" />
        </button>
      )}
      {uploading && <span className="absolute bottom-0 start-0 h-[2px] bg-primary transition-[width]" style={{ width: progress + "%" }} />}
    </div>
  );
}
