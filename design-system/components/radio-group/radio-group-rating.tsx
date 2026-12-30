import { useId, type ReactNode } from "react";

/** Values and marks belong to the scale. The native radio group supplies keyboard and form behavior. */
export function Rating({ label, options, value, defaultValue, onValueChange, name, required, disabled, renderMark }: {
  label: string;
  options: readonly { value: number; label: string; disabled?: boolean }[];
  value?: number | null;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  name?: string;
  required?: boolean;
  disabled?: boolean;
  renderMark?: (value: number) => ReactNode;
}) {
  const fallback = useId();
  return <fieldset data-slot="rating" disabled={disabled} className="min-w-0">
    <legend className="text-label-sm">{label}</legend>
    <div className="flex flex-wrap gap-2xs">
      {options.map(option => <label key={option.value} className="relative inline-flex">
        <input type="radio" className="peer sr-only" name={name ?? fallback} value={option.value}
          required={required} disabled={option.disabled} aria-label={option.label}
          checked={value === undefined ? undefined : value === option.value}
          defaultChecked={value === undefined ? defaultValue === option.value : undefined}
          onChange={() => onValueChange?.(option.value)} />
        <span aria-hidden className="inline-flex min-h-control-md min-w-control-md items-center justify-center rounded-md px-xs text-body-sm peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus peer-checked:bg-primary-subtle peer-checked:text-primary-fg peer-checked:underline peer-checked:ring-1 peer-disabled:opacity-50 pointer-coarse:min-h-touch pointer-coarse:min-w-touch">
          {renderMark ? renderMark(option.value) : option.label}
        </span>
      </label>)}
    </div>
  </fieldset>;
}
