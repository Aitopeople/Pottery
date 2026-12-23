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
  className?: string;
}

export function Progress({ value, label, labels, className, ...props }: ProgressProps) {
  const l = useLabels(allLabels, labels);
  return (
    <Base.Root data-slot="progress" value={value} getAriaValueText={(formatted, raw) => (raw == null ? l.indeterminate : formatted)} className={cn("cn-root", className)} aria-label={label ? undefined : props["aria-label"]}>
      {label && (
        <div className="cn-head">
          <Base.Label className="cn-label">{label}</Base.Label>
          <Base.Value className="cn-value" />
        </div>
      )}
      <Base.Track className="cn-track">
        <Base.Indicator className="cn-indicator" />
      </Base.Track>
    </Base.Root>
  );
}
