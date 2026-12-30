import * as React from "react";

export function PageSize({ label, sizes, value, onSizeChange, disabled, className }: {
  label: string; sizes: readonly number[]; value: number; onSizeChange: (value: number) => void;
  disabled?: boolean; className?: string;
}) {
  return <label className="inline-flex items-center gap-xs text-body-sm">{label}
    <select className={className} disabled={disabled} value={value} onChange={e => onSizeChange(Number(e.currentTarget.value))}>
      {sizes.map(n => <option key={n} value={n}>{n}</option>)}
    </select>
  </label>;
}

/** Enter requests a valid page. Escape and blur discard uncommitted text. */
export function PageJump({ page, pageCount, label, onPageChange, pending, className }: {
  page: number; pageCount: number; label: string; onPageChange: (value: number) => void;
  pending?: boolean; className?: string;
}) {
  const [input, setDraft] = React.useState<{ page: number; pageCount: number; text: string }>();
  if (input && (input.page !== page || input.pageCount !== pageCount)) setDraft(undefined);
  const draft = input?.text;
  return <input type="text" inputMode="numeric" aria-label={label} size={String(pageCount).length + 1}
    value={draft ?? String(page)} className={className} readOnly={pending || pageCount < 1}
    onChange={e => setDraft({ page, pageCount, text: e.currentTarget.value })} onBlur={() => setDraft(undefined)}
    onKeyDown={e => {
      if (e.nativeEvent.isComposing || e.keyCode === 229) return;
      if (e.key === "Escape" && draft != null) { e.preventDefault(); e.stopPropagation(); setDraft(undefined); }
      if (e.key !== "Enter") return;
      e.preventDefault();
      if (pending || draft == null) return;
      const n = Number(draft);
      if (/^\d+$/.test(draft) && n >= 1 && n <= pageCount && n !== page) onPageChange(n);
      setDraft(undefined);
    }} />;
}
