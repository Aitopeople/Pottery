import { X } from "lucide-react";
import { PotteryIcon } from "@/lib/pottery-icons";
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
  /** Allow the next draft to change while the previous request is in flight. */
  editWhilePending?: boolean;
  error?: string;
  onApply?: () => void;
  onReset?: () => void;
  /** Replace the action row contents. Use null to hide it. */
  actions?: React.ReactNode;
  /** Use a labelled group inside an existing form or with live inputs. */
  as?: "form" | "div";
  onRemove?: (id: string) => void;
  labels?: Partial<typeof english>;
  className?: string;
  classNames?: Partial<Record<"row" | "fields" | "actions" | "summary", string>>;
  /** Let individual fields determine their own width. */
  growFields?: boolean;
  direction?: "row" | "column";
}

/** The caller owns data, URL and request lifetime. */
export function FilterBar({ label, children, applied = [], dirty, pending, editWhilePending, disabled, error, onApply, onReset, onRemove, actions, as, labels, className, classNames, direction, growFields = true }: FilterBarProps) {
  const l = useLabels(text, labels);
  const Root = as ?? (onApply ? "form" : "div");
  const form = Root === "form";
  const fields = React.useRef<HTMLFieldSetElement>(null);
  const vertical = direction === "column";
  const locked = !!pending || !!disabled;
  const apply = React.useRef<HTMLButtonElement>(null);
  const status = React.useId();
  return (
    <Root role={form ? undefined : "group"} data-slot="filter-bar" aria-label={label} aria-describedby={status}
      className={cn("flex min-w-0 flex-col gap-sm text-body-sm text-fg wrap-anywhere", className)}
      onKeyDown={form ? event => {
        if (event.key === "Enter" && isComposing(event)) event.preventDefault();
      } : undefined}
      onSubmit={form ? event => {
        event.preventDefault();
        if (!locked) onApply?.();
      } : undefined}
      onReset={form ? event => {
        event.preventDefault();
        if (!locked) onReset?.();
      } : undefined}>
      <div className={cn("flex min-w-0 flex-wrap gap-sm", vertical ? "flex-col items-stretch" : "items-end", classNames?.row)}>
        <fieldset ref={fields} tabIndex={-1} aria-label={label} disabled={disabled || (pending && !editWhilePending)} className={cn("flex min-w-0 flex-wrap items-start gap-sm", !vertical && "grow", growFields && "[:where(&>*)]:grow [:where(&>*)]:min-w-[min(12rem,100%)]", classNames?.fields)}>
          {children}
        </fieldset>
        {(actions !== undefined ? actions != null && actions !== false : !!(onReset || onApply)) &&
          <div className={cn("flex min-w-0 flex-wrap items-center gap-xs", classNames?.actions)}>
            {actions !== undefined ? <fieldset disabled={locked} className="contents">{actions}</fieldset> : <>
              {onReset && <Button type={form ? "reset" : "button"} onClick={form ? undefined : onReset}
                variant="secondary" disabled={locked}>{l.reset}</Button>}
              {onApply && <Button ref={apply} type={form ? "submit" : "button"} onClick={form ? undefined : onApply}
                loading={pending} disabled={disabled}>{pending ? l.applying : l.apply}</Button>}
            </>}
          </div>}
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
                    (apply.current ?? fields.current)?.focus();
                    onRemove(filter.id);
                  }}>
                  <span className="min-w-0 wrap-anywhere">{filter.label}</span>
                  <PotteryIcon name="close" glyph={X} size="sm" className="shrink-0" />
                </Button>
              ) : <span className="text-label-sm text-fg-subtle">{filter.label}</span>}
            </li>
          ))}
        </ul>
      )}
    </Root>
  );
}
