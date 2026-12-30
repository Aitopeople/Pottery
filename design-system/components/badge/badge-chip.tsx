import type { ReactNode } from "react";

type Removal = { onRemove: () => void; removeLabel: string; removeIcon?: ReactNode } | {
  onRemove?: never; removeLabel?: never; removeIcon?: never;
};

export type ChipProps = Removal & {
  children: ReactNode;
  selected?: boolean;
  onPress?: () => void;
  disabled?: boolean;
  className?: string;
};

/** Optional sibling controls keep a press distinct from removing the item. */
export function Chip({ children, selected, onPress, onRemove, removeLabel, removeIcon, disabled, className }: ChipProps) {
  return <span data-slot="chip" data-selected={selected || undefined}
    className={className ?? "inline-flex max-w-full items-center gap-2xs rounded-md bg-surface-muted px-xs text-body-sm text-fg data-selected:bg-primary-subtle data-selected:text-primary-fg"}>
    {onPress ? <button type="button" className="min-h-control-sm wrap-anywhere aria-pressed:underline" disabled={disabled}
      aria-pressed={selected} onClick={onPress}>{children}</button> :
      <span className="wrap-anywhere">{children}</span>}
    {onRemove && <button type="button" disabled={disabled} aria-label={removeLabel} onClick={onRemove}
      className="inline-flex min-h-control-sm min-w-control-sm wrap-anywhere items-center justify-center">{removeIcon ?? removeLabel}</button>}
  </span>;
}
