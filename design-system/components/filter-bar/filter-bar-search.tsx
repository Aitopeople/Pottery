import * as React from "react";

export interface SearchFieldProps extends Omit<React.ComponentPropsWithoutRef<"input">, "type" | "value" | "defaultValue" | "onChange"> {
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  /** Optional icon or label for opening a collapsed search. */
  trigger?: React.ReactNode;
  clearLabel?: string;
}

export function SearchField({ label, value, onValueChange, trigger, clearLabel, disabled, onKeyDown, onFocus, ...input }: SearchFieldProps) {
  const [open, setOpen] = React.useState(false);
  const control = React.useRef<HTMLInputElement>(null);
  const button = React.useRef<HTMLButtonElement>(null);
  const visible = trigger == null || open || value !== "";
  return <div data-slot="search-field" className="flex min-w-0 items-center gap-xs">
    {trigger != null && <button ref={button} type="button" aria-label={label} aria-expanded={visible} disabled={disabled}
      className="min-h-control-md min-w-control-md" onClick={() => {
        if (!visible) setOpen(true);
        else if (value) control.current?.focus();
        else setOpen(false);
      }}>{trigger}</button>}
    {visible && <input {...input} ref={control} type="search" disabled={disabled} value={value} aria-label={label}
      className={input.className ?? "min-h-control-md min-w-0 grow rounded-md border border-line-strong bg-surface px-sm text-body-sm text-fg"}
      autoFocus={open || input.autoFocus} onChange={e => { if (!input.readOnly) onValueChange(e.currentTarget.value); }}
      onFocus={e => { if (trigger != null) setOpen(true); onFocus?.(e); }}
      onKeyDown={e => {
        onKeyDown?.(e);
        if (e.defaultPrevented || e.nativeEvent.isComposing || e.nativeEvent.keyCode === 229 || e.key !== "Escape") return;
        if (value ? input.readOnly : !open || trigger == null) return;
        e.preventDefault();
        e.stopPropagation();
        if (value) { setOpen(true); onValueChange(""); }
        else { setOpen(false); button.current?.focus(); }
      }} />}
    {!input.readOnly && clearLabel && value && <button type="button" disabled={disabled} onClick={() => {
      setOpen(true); onValueChange(""); control.current?.focus();
    }}>{clearLabel}</button>}
  </div>;
}
