import { Progress as Base } from "@base-ui/react/progress";
import { useLabels } from "@/components/ui/pottery-provider";
import { cn } from "@/lib/utils";

const defaultLabels = { indeterminate: "Indeterminate progress" };
const koreanLabels: typeof defaultLabels = { indeterminate: "진행 중" };
const allLabels = { en: defaultLabels, ko: koreanLabels };

export interface ProgressProps {
  value: number | null;
  max?: number;
  formatValue?: (value: number, max: number) => string;
  status?: "active" | "success" | "error";
  statusText?: string;
  label?: string;
  /** Names the bar when there is no visible `label`. */
  "aria-label"?: string;
  /** Built-in text, in the current language. Pass only the entries to change. */
  labels?: Partial<typeof defaultLabels>;
  unstyled?: boolean;
  classNames?: Partial<Record<"root" | "head" | "label" | "value" | "track" | "indicator", string>>;
  className?: string;
}

export function Progress({ value, max = 100, formatValue, status, statusText, label, labels, unstyled, classNames, className, ...props }: ProgressProps) {
  const l = useLabels(allLabels, labels);
  const total = Number.isFinite(max) && max > 0 ? max : 100;
  const shown = value == null ? undefined : formatValue?.(value, total);
  return (
    <Base.Root data-slot="progress" data-state={status} value={value} max={total} getAriaValueText={(formatted, raw) => [raw == null ? l.indeterminate : shown ?? formatted, statusText].filter(Boolean).join(", ")} className={cn(!unstyled && "cn-root", classNames?.root, className)} aria-label={label ? undefined : props["aria-label"]}>
      {label && (
        <div className={cn(!unstyled && "cn-head", classNames?.head)}>
          <Base.Label className={cn(!unstyled && "cn-label", classNames?.label)}>{label}</Base.Label>
          {shown == null ? <Base.Value className={cn(!unstyled && "cn-value", classNames?.value)} /> : <span className={cn(!unstyled && "cn-value", classNames?.value)}>{shown}</span>}
        </div>
      )}
      <Base.Track className={cn(!unstyled && "cn-track", classNames?.track)}>
        <Base.Indicator className={cn(!unstyled && "cn-indicator", classNames?.indicator)} />
      </Base.Track>
      {statusText && <span className={unstyled ? undefined : "text-body-sm"}>{statusText}</span>}
    </Base.Root>
  );
}
