import * as React from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useLabels } from "@/components/ui/pottery-provider";
import { cn, isComposing } from "@/lib/utils";

const english = {
  edit: "Edit", save: "Save", cancel: "Cancel", saving: "Saving…", empty: "No value",
  failed: "Couldn’t save. Your draft is here. Try again.",
  conflict: "The value changed elsewhere. Copy your draft or cancel to see the latest value.",
};
const korean: typeof english = {
  edit: "수정", save: "저장", cancel: "취소", saving: "저장 중…", empty: "값 없음",
  failed: "저장하지 못했어요. 작성한 내용은 남아 있어요. 다시 시도해 주세요.",
  conflict: "다른 곳에서 값이 바뀌었어요. 작성한 내용을 복사하거나 취소해서 새 값을 확인하세요.",
};
const allLabels = { en: english, ko: korean };

export interface EditableProps {
  label: string;
  value?: string;
  defaultValue?: string;
  /** Runs only on submit. Reject to retain the draft. Check permission and version in the service. */
  onSave?: (next: string, previous: string, signal: AbortSignal) => void | Promise<void>;
  /** Emitted after a successful save. Controlled callers apply the new value here. */
  onValueChange?: (next: string) => void;
  /** Observe local edits without committing them. Null signals save or cancellation. */
  onDraftChange?: (text: string | null) => void;
  validate?: (draft: string) => string | undefined;
  disabled?: boolean;
  labels?: Partial<typeof english>;
  className?: string;
}

export function Editable({ label, value, defaultValue = "", onSave, onValueChange, onDraftChange, validate, disabled = false, labels, className }: EditableProps) {
  const l = useLabels(allLabels, labels);
  const [local, setLocal] = React.useState(defaultValue);
  const current = value ?? local;
  const [draft, setDraft] = React.useState<{ base: string; text: string } | null>(null);
  const [problem, setProblem] = React.useState<string>();
  const [saving, setSaving] = React.useState(false);
  const request = React.useRef<AbortController | null>(null);
  const labelId = React.useId();
  const errorId = React.useId();
  const root = React.useRef<HTMLDivElement>(null);
  const input = React.useRef<HTMLInputElement>(null);
  const notice = React.useRef<HTMLParagraphElement>(null);
  const trigger = React.useRef<HTMLButtonElement>(null);
  const restore = React.useRef(false);
  // Not when the source already holds the draft: the owner may apply it inside onSave.
  const conflict = !!draft && current !== draft.base && current !== draft.text;
  const error = conflict ? l.conflict : problem;

  // A different source value or a permission change invalidates an in-flight save.
  const invalidated = conflict || disabled;
  if (invalidated && saving) setSaving(false);
  if (disabled && draft) setDraft(null);
  if (disabled && problem) setProblem(undefined);
  React.useLayoutEffect(() => {
    if (!invalidated) return;
    request.current?.abort();
    request.current = null;
  }, [invalidated]);

  React.useLayoutEffect(() => () => {
    const pending = request.current;
    request.current = null;
    pending?.abort();
  }, []);

  const editing = !!draft && !disabled;
  React.useLayoutEffect(() => {
    if (editing) {
      input.current?.focus();
      input.current?.select();
    } else if (restore.current) trigger.current?.focus();
    restore.current = false;
  }, [editing]);

  React.useLayoutEffect(() => {
    // A wrapped error can push the still-focused Save button below a short viewport.
    // Show the message first and give the current control priority if both cannot fit.
    const group = root.current;
    const active = group?.ownerDocument.activeElement;
    if (!group || !active || !group.contains(active) || (!error && !saving)) return;
    const nearest = { block: "nearest", inline: "nearest", behavior: "instant" } as const;
    notice.current?.scrollIntoView?.(nearest);
    active.scrollIntoView?.(nearest);
  }, [error, saving]);

  const close = () => {
    request.current?.abort();
    request.current = null;
    setSaving(false);
    restore.current = !!root.current?.contains(root.current.ownerDocument.activeElement);
    setProblem(undefined);
    setDraft(null);
    onDraftChange?.(null);
  };

  async function submit() {
    if (!draft || disabled || conflict || request.current) return;
    const issue = validate?.(draft.text);
    if (issue) {
      setProblem(issue);
      input.current?.focus();
      return;
    }
    if (draft.text === current) return close();
    const attempt = new AbortController();
    request.current = attempt;
    setProblem(undefined);
    setSaving(true);
    try {
      await onSave?.(draft.text, draft.base, attempt.signal);
    } catch {
      if (request.current === attempt) setProblem(l.failed);
      return;
    } finally {
      if (request.current === attempt) {
        request.current = null;
        setSaving(false);
      }
    }
    if (attempt.signal.aborted) return;
    if (value === undefined) setLocal(draft.text);
    close();
    onValueChange?.(draft.text);
  }

  return (
    <div ref={root} data-slot="editable" role="group" aria-labelledby={labelId}
      className={cn("flex min-w-0 flex-col gap-xs text-body-sm text-fg wrap-anywhere", className)}
      onKeyDown={event => {
        if (draft && event.key === "Escape" && !isComposing(event)) {
          event.preventDefault();
          event.stopPropagation();
          close();
        }
      }}>
      <span id={labelId} className="text-label-sm font-medium text-fg-subtle">{label}</span>
      {draft && !disabled ? (
        <>
          <Input ref={input} aria-labelledby={labelId} aria-invalid={!!error} aria-describedby={error ? errorId : undefined}
            readOnly={saving || conflict} value={draft.text}
            onChange={event => {
              setDraft({ base: current, text: event.currentTarget.value });
              onDraftChange?.(event.currentTarget.value);
              setProblem(undefined);
            }}
            onKeyDown={event => {
              if (event.key !== "Enter") return;
              event.preventDefault();
              void submit();
            }} />
          {error && <p ref={notice} role="alert" id={errorId} className="scroll-my-xs text-label-sm text-danger-fg">{error}</p>}
          <div className="flex flex-wrap items-center justify-end gap-xs">
            <Button type="button" variant="ghost" size="sm" onClick={close}>{l.cancel}</Button>
            <Button type="button" size="sm" className="scroll-my-xs" disabled={conflict} focusableWhenDisabled={conflict}
              loading={saving} onClick={() => void submit()}>{saving ? l.saving : l.save}</Button>
          </div>
        </>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-xs">
          <span className={cn("min-w-0", !current && "text-fg-subtle")}>{current || l.empty}</span>
          <Button ref={trigger} type="button" variant="secondary" size="sm" disabled={disabled} aria-label={l.edit + " " + label}
            onClick={() => setDraft({ base: current, text: current })}>{l.edit}</Button>
        </div>
      )}
    </div>
  );
}
