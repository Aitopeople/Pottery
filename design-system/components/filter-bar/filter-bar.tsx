import * as React from "react";
import { Button } from "@/components/ui/button";
import { useLabels } from "@/components/ui/pottery-provider";
import { cn, isComposing } from "@/lib/utils";

export interface AppliedFilter {
  /** Stable across translations and reordering. */
  id: string;
  label: string;
  removable?: boolean;
}

const english = {
  applied: "Applied filters", apply: "Apply", applying: "Applying…", reset: "Reset",
  dirty: "Changes have not been applied.", clear: (label: string) => "Remove " + label,
};
const korean: typeof english = {
  applied: "적용한 조건", apply: "적용", applying: "적용 중…", reset: "초기화",
  dirty: "수정한 조건을 아직 적용하지 않았어요.", clear: (label) => label + " 삭제",
};
const text = { en: english, ko: korean };

export interface FilterBarProps {
  label: string;
  /** Inputs edit the caller's draft. The applied summary can differ until the request succeeds. */
  children: React.ReactNode;
  applied?: readonly AppliedFilter[];
  dirty?: boolean;
  disabled?: boolean;
  pending?: boolean;
  error?: string;
  onApply: () => void;
  onReset: () => void;
  onRemove?: (id: string) => void;
  labels?: Partial<typeof english>;
  className?: string;
  classNames?: Partial<Record<"row" | "fields" | "actions" | "summary", string>>;
  /** Let individual fields determine their own width. */
  growFields?: boolean;
  direction?: "row" | "column";
}

/** The caller owns data, URL and request lifetime. This is a form, so do not nest it inside another. */
export function FilterBar({ label, children, applied = [], dirty, pending, disabled, error, onApply, onReset, onRemove, labels, className, classNames, direction, growFields = true }: FilterBarProps) {
  const l = useLabels(text, labels);
  const vertical = direction === "column";
  const locked = !!pending || !!disabled;
  const apply = React.useRef<HTMLButtonElement>(null);
  const status = React.useId();
  return (
    <form data-slot="filter-bar" aria-label={label} aria-describedby={status}
      className={cn("flex min-w-0 flex-col gap-sm text-body-sm text-fg wrap-anywhere", className)}
      onKeyDown={event => {
        if (event.key === "Enter" && isComposing(event)) event.preventDefault();
      }}
      onSubmit={event => {
        event.preventDefault();
        if (!locked) onApply();
      }}
      onReset={event => {
        // Let controlled fields and query state reset together.
        event.preventDefault();
        if (!locked) onReset();
      }}>
      <div className={cn("flex min-w-0 flex-wrap gap-sm", vertical ? "flex-col items-stretch" : "items-end", classNames?.row)}>
        <fieldset aria-label={label} disabled={locked} className={cn("flex min-w-0 flex-wrap items-start gap-sm", !vertical && "grow min-w-[min(16rem,100%)]", growFields ? "[&>*]:grow [&>*]:min-w-[min(12rem,100%)]" : "[&>*]:min-w-0", classNames?.fields)}>
          {children}
        </fieldset>
        <div className={cn("flex min-w-0 flex-wrap items-center gap-xs", classNames?.actions)}>
          <Button type="reset" variant="secondary" disabled={locked}>{l.reset}</Button>
          <Button ref={apply} type="submit" loading={pending} disabled={disabled}>{pending ? l.applying : l.apply}</Button>
        </div>
      </div>
      <div id={status} role="status" className="empty:sr-only text-label-sm text-fg-subtle">
        {pending ? l.applying : dirty ? l.dirty : null}
      </div>
      {error && <p role="alert" className="text-body-sm text-danger-fg">{error}</p>}
      {!!applied.length && (
        <ul aria-label={l.applied} className={cn("flex min-w-0 flex-wrap items-center gap-xs", classNames?.summary)}>
          {applied.map(filter => (
            <li key={filter.id} className="min-w-0 max-w-full">
              {onRemove && filter.removable !== false ? (
                <Button type="button" size="sm" variant="secondary" disabled={locked} aria-label={l.clear(filter.label)}
                  onClick={() => {
                    if (locked) return;
                    // The current control may disappear immediately after this action.
                    apply.current?.focus();
                    onRemove(filter.id);
                  }}>
                  <span className="min-w-0 wrap-anywhere">{filter.label}</span>
                  <svg aria-hidden viewBox="0 0 16 16" className="size-icon-sm shrink-0" stroke="currentColor" strokeWidth="1.5" fill="none">
                    <path d="m4 4 8 8m0-8-8 8" />
                  </svg>
                </Button>
              ) : <span className="text-label-sm text-fg-subtle">{filter.label}</span>}
            </li>
          ))}
        </ul>
      )}
    </form>
  );
}
