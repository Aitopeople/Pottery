import { Progress as Base } from "@base-ui/react/progress";
import { useLabels } from "@/components/ui/pottery-provider";
import { cn } from "@/lib/utils";

const defaultLabels = { indeterminate: "Indeterminate progress" };
const koreanLabels: typeof defaultLabels = { indeterminate: "진행 중" };
const allLabels = { en: defaultLabels, ko: koreanLabels };

export interface ProgressProps {
  value: number | null;
  label?: string;
  /** Names the bar when there is no visible `label`. */
  "aria-label"?: string;
  /** Built-in text, in the current language. Pass only the entries to change. */
  labels?: Partial<typeof defaultLabels>;
  unstyled?: boolean;
  classNames?: Partial<Record<"root" | "head" | "label" | "value" | "track" | "indicator", string>>;
  className?: string;
}

export function Progress({ value, label, labels, unstyled, classNames, className, ...props }: ProgressProps) {
  const l = useLabels(allLabels, labels);
  return (
    <Base.Root data-slot="progress" value={value} getAriaValueText={(formatted, raw) => (raw == null ? l.indeterminate : formatted)} className={cn(!unstyled && "cn-root", classNames?.root, className)} aria-label={label ? undefined : props["aria-label"]}>
      {label && (
        <div className={cn(!unstyled && "cn-head", classNames?.head)}>
          <Base.Label className={cn(!unstyled && "cn-label", classNames?.label)}>{label}</Base.Label>
          <Base.Value className={cn(!unstyled && "cn-value", classNames?.value)} />
        </div>
      )}
      <Base.Track className={cn(!unstyled && "cn-track", classNames?.track)}>
        <Base.Indicator className={cn(!unstyled && "cn-indicator", classNames?.indicator)} />
      </Base.Track>
    </Base.Root>
  );
}
