import { LoaderCircle } from "lucide-react";
import { PotteryIcon } from "@/lib/pottery-icons";
import { useLabels } from "@/components/ui/pottery-provider";
import { cn } from "@/lib/utils";

const sizes = { sm: [16, "size-(--spacing-md)"], md: [24, "size-(--spacing-lg)"], lg: [32, "size-(--spacing-xl)"] } as const;

const text = { en: { label: "Loading" }, ko: { label: "불러오는 중" } };

export interface SpinnerProps {
  size?: keyof typeof sizes;
  /** Read by screen readers. "Loading" in the current language by default. */
  label?: string;
  className?: string;
}

export function Spinner({ size = "md", label, className }: SpinnerProps) {
  const l = useLabels(text, { label });
  return (
    <span role="status" data-slot="spinner" className={cn("inline-flex", className)}>
      <PotteryIcon name="loading" glyph={LoaderCircle} size={sizes[size][0]}
        className={cn("animate-spin text-primary motion-reduce:animate-none", sizes[size][1])} />
      <span className="sr-only">{l.label}</span>
    </span>
  );
}
