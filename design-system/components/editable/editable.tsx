import * as React from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn, isComposing } from "@/lib/utils";

const english = {
  edit: "Edit", save: "Save", cancel: "Cancel", saving: "Saving…", empty: "No value",
  failed: "Couldn’t save. Your draft is here. Try again.",
  conflict: "The value changed elsewhere. Copy your draft or cancel to see the latest value.",
};

export interface EditableProps {
  label: string;
  value?: string;
  defaultValue?: string;
  /** Runs only on submit. Reject to retain the draft. Check permission and version in the service. */
  onSave?: (next: string, previous: string, signal: AbortSignal) => void | Promise<void>;
  /** Emitted after a successful save. Controlled callers apply the new value here. */
  onValueChange?: (next: string) => void;
  validate?: (draft: string) => string | undefined;
  disabled?: boolean;
  labels?: Partial<typeof english>;
  className?: string;
}

export function Editable({ label, value, defaultValue = "", onSave, onValueChange, validate, disabled = false, labels, className }: EditableProps) {
  const l = { ...english, ...labels };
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
  const conflict = !!draft && current !== draft.base;
  const error = conflict ? l.conflict : problem;

  React.useLayoutEffect(() => {
    // A different source value, a permission change or an unmount invalidates an in-flight save.
    setSaving(false);
    if (disabled) {
      setDraft(null);
      setProblem(undefined);
    }
    return () => {
      const pending = request.current;
      request.current = null;
      pending?.abort();
    };
  }, [current, disabled]);

  React.useLayoutEffect(() => {
    if (draft && !disabled) {
      input.current?.focus();
      input.current?.select();
    } else if (restore.current) trigger.current?.focus();
    restore.current = false;
  }, [!!draft, disabled]);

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
              setDraft({ ...draft, text: event.currentTarget.value });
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
