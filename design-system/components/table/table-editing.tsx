import { Pencil, Check, X } from "lucide-react";
import { PotteryIcon } from "@/lib/pottery-icons";
import * as React from "react";
import { cn } from "@/lib/utils";
import type { Draft, DraftEntry, EditProps } from "./table-view";

// Only the mounted editor subscribes. A pending save may finish while its
// cell is hidden, or after another editor has mounted for the same key.
function draftEntry(drafts: Map<string, DraftEntry>, key: string, initial: Draft): DraftEntry {
  const seeded = initial !== null;
  let current = initial;
  let notify: (() => void) | undefined;
  const entry: DraftEntry = {
    read: () => current,
    subscribe(listener) {
      notify = listener;
      if (current) drafts.set(key, entry);
      return () => { notify = undefined; };
    },
    update(next) {
      current = next;
      if (next || seeded) drafts.set(key, entry);
      else drafts.delete(key);
      notify?.();
    },
  };
  return entry;
}

function EditableValue<T>({ row, id, col, edit, labels, drafts, trackDraft }: EditProps<T>) {
  // Sessions belong to this mounted table. Only active drafts and dismissed
  // default values need entries while a page or filter hides their cells.
  const key = JSON.stringify([id, col.key]);
  const allowed = edit.canEdit?.(row) !== false;
  const [entry] = React.useState<DraftEntry>(() => {
    const saved = drafts.get(key);
    if (saved) return saved;
    const initial = allowed ? edit.defaultDraft?.(row) : undefined;
    return draftEntry(drafts, key, initial === undefined ? null : { value: initial, error: edit.validate?.(initial, row) });
  });
  const { read, update, subscribe } = entry;
  const snapshot = React.useSyncExternalStore(subscribe, read, read);
  const draft = snapshot?.value ?? null;
  const saving = !!snapshot?.saving;
  const error = snapshot?.error;
  React.useEffect(() => {
    if (!allowed && snapshot) update(null);
  }, [allowed, snapshot, update]);
  const editing = allowed && draft !== null;
  React.useEffect(() => {
    if (!editing || !trackDraft) return;
    trackDraft(id, true);
    return () => trackDraft(id, false);
  }, [id, editing, trackDraft]);
  const errorId = React.useId();
  const trigger = React.useRef<HTMLButtonElement>(null);
  const input = React.useRef<HTMLInputElement>(null);
  const restore = React.useRef(false);
  React.useLayoutEffect(() => {
    if (!restore.current) return;
    restore.current = false;
    (draft === null ? trigger : input).current?.focus();
  });
  const name = labels.edit(col.label ?? (typeof col.header === "string" ? col.header : col.key), id);
  const cancel = () => {
    restore.current = true;
    update(null);
    edit.onCancel?.(row);
  };
  const commit = async () => {
    if (draft === null || read()?.saving || !allowed) return;
    const reason = edit.validate?.(draft, row);
    if (reason) {
      update({ value: draft, error: reason });
      input.current?.focus();
      return;
    }
    const pending = { value: draft, saving: true };
    // Keep focus in the editor while the save button is disabled.
    input.current?.focus();
    update(pending);
    try {
      await edit.save(row, draft);
      if (read() !== pending) return;
      restore.current = input.current === input.current?.ownerDocument.activeElement;
      update(null);
    } catch {
      if (read() !== pending) return;
      restore.current = input.current === input.current?.ownerDocument.activeElement;
      update({ value: draft, error: labels.failed });
    }
  };
  if (!allowed) return <>{col.cell(row)}{" "}<span aria-hidden className="cn-edit-space" /></>;
  if (draft === null) return <>
    {col.cell(row)}{" "}
    <button ref={trigger} type="button" className="cn-edit" aria-label={name} title={name}
      onClick={() => { restore.current = true; update({ value: edit.value(row) }); }}>
      <PotteryIcon name="edit" glyph={Pencil} />
    </button>
  </>;
  return <div aria-busy={saving} onKeyDown={e => {
    if (e.nativeEvent.isComposing || saving) return;
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); cancel(); }
    if (e.key === "Enter" && e.target === input.current) { e.preventDefault(); void commit(); }
  }}>
    <div className="cn-editor">
      <input ref={input} inputMode={edit.inputMode}
        className={cn("cn-input", edit.inputMode === "numeric" && "cn-input-number")}
        aria-label={name} value={draft} readOnly={saving}
        aria-invalid={!!error} aria-describedby={error ? errorId : undefined}
        onChange={e => update({ value: e.target.value })} />
      <div className="cn-edit-actions">
        <button type="button" className="cn-edit" title={labels.save} disabled={saving} onClick={commit}>
          <span className="sr-only">{labels.save}</span>
          <PotteryIcon name="check" glyph={Check} />
        </button>
        <button type="button" className="cn-edit" title={labels.cancel} disabled={saving} onClick={cancel}>
          <span className="sr-only">{labels.cancel}</span>
          <PotteryIcon name="close" glyph={X} />
        </button>
      </div>
    </div>
    {error && <div id={errorId} role="alert" className="cn-error">{error}</div>}
  </div>;
}

export function editing() {
  return { Editor: EditableValue };
}
