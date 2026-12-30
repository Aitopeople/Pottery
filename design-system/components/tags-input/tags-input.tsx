import { X } from "lucide-react";
import { PotteryIcon } from "@/lib/pottery-icons";
import * as React from "react";
import { flushSync } from "react-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useLabels } from "@/components/ui/pottery-provider";
import { cn, isComposing } from "@/lib/utils";

const english = {
  add: "Add", hint: "Press Enter to add. Separate pasted entries with commas or line breaks.",
  remove: (value: string) => "Remove " + value,
  duplicate: "Already added.",
  limit: (n: number) => `Limit of ${n} reached. Remaining entries are still in the input.`,
  count: (n: number) => `${n} added`,
};
const korean: typeof english = {
  add: "추가", hint: "Enter로 추가하세요. 여러 항목은 쉼표나 줄 바꿈으로 구분해 붙여넣으세요.",
  remove: (value) => value + " 삭제",
  duplicate: "이미 추가한 항목이에요.",
  limit: (n) => `${n}개까지 추가할 수 있어요. 나머지는 입력 칸에 남겨 뒀어요.`,
  count: (n) => `${n}개 추가됨`,
};
const allLabels = { en: english, ko: korean };

export interface TagsInputProps {
  label: string;
  name?: string;
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (next: string[]) => void;
  max?: number;
  /** Compare identities without changing displayed or submitted text. */
  tagKey?: (tag: string) => string;
  disabled?: boolean;
  labels?: Partial<typeof english>;
  className?: string;
}

const empty: string[] = [];
const delimiter = /[,\r\n\t]+/;
const identity = (word: string) => word.trim().normalize("NFC");

/** Enter and paste accept complete items. Never drop an entry past the limit. */
export function TagsInput({ tagKey = identity, label, name, value, defaultValue = empty, onValueChange, max, disabled, labels, className }: TagsInputProps) {
  const l = useLabels(allLabels, labels);
  const inputId = React.useId();
  const hintId = React.useId();
  const feedbackId = React.useId();
  const field = React.useRef<HTMLInputElement>(null);
  const actions = React.useRef<Array<HTMLElement | null>>([]);
  const [local, setLocal] = React.useState(defaultValue);
  const tags = value ?? local;
  const [text, setText] = React.useState("");
  const [problem, setProblem] = React.useState<"duplicate" | "limit">();
  const limit = max === undefined || !Number.isFinite(max) ? Infinity : Math.max(0, Math.floor(max));
  const feedback = problem === "limit" && tags.length >= limit ? l.limit(limit) : problem === "duplicate" ? l.duplicate : undefined;

  React.useEffect(() => {
    const form = field.current?.form;
    if (!form) return;
    // React delegates onReset above the form. Wait for all handlers to finish
    // before checking cancellation, including a parent protecting an unsaved draft.
    const reset = (event: Event) => queueMicrotask(() => {
      if (event.defaultPrevented || field.current?.form !== form) return;
      if (value === undefined) setLocal(defaultValue);
      setText("");
      setProblem(undefined);
    });
    form.addEventListener("reset", reset);
    return () => form.removeEventListener("reset", reset);
  }, [value, defaultValue]);

  // Text left in the field when the form is submitted counts as a tag. Runs before the form's own handler.
  const beforeSubmit = React.useRef<(event: Event) => void>(undefined);
  React.useLayoutEffect(() => {
    beforeSubmit.current = event => {
      if (!text.trim() || field.current?.matches(":disabled")) return;
      let fits = true;
      // The handler and the form's data are read next, so the new tag has to be on the page by then.
      flushSync(() => { fits = commit(text); });
      if (fits) return;
      if (!event.defaultPrevented) focusAfterEdit(field.current);
      event.preventDefault();
      event.stopPropagation();
    };
  });
  React.useEffect(() => {
    const form = field.current?.form;
    if (!form) return;
    const submit = (event: Event) => beforeSubmit.current?.(event);
    form.addEventListener("submit", submit, true);
    return () => form.removeEventListener("submit", submit, true);
  }, []);

  function change(next: string[]) {
    if (value === undefined) setLocal(next);
    onValueChange?.(next);
  }

  function focusAfterEdit(target: HTMLElement | null | undefined) {
    if (!target) return;
    target.focus();
    // Wrapping added tags moves an already focused field without a focus
    // change. Reveal the result after layout, only while the user stays here.
    target.ownerDocument.defaultView?.requestAnimationFrame(() => {
      if (!target.isConnected || target.ownerDocument.activeElement !== target) return;
      const nearest = { block: "nearest", inline: "nearest", behavior: "instant" } as const;
      if (target === field.current) target.parentElement?.scrollIntoView?.(nearest);
      target.scrollIntoView?.(nearest);
    });
  }

  /** Adds the entries that fit and leaves the rest as text. False when some are left. */
  function commit(raw: string) {
    const seen = new Set(tags.map(tag => tagKey(tag)));
    const extra: string[] = [], left: string[] = [];
    let duplicate = false;
    for (const term of raw.split(delimiter).map(s => s.trim()).filter(Boolean)) {
      const key = tagKey(term);
      if (seen.has(key)) { duplicate = true; continue; }
      seen.add(key);
      if (tags.length + extra.length < limit) extra.push(term);
      else left.push(term);
    }
    setText(left.join(", "));
    setProblem(left.length ? "limit" : duplicate ? "duplicate" : undefined);
    if (extra.length) change([...tags, ...extra]);
    return !left.length;
  }

  function add(raw: string) {
    if (disabled) return;
    commit(raw);
    focusAfterEdit(field.current);
  }

  function remove(index: number) {
    if (disabled) return;
    // Focus a surviving control before React unmounts the current button.
    focusAfterEdit(actions.current[index + 1] ?? actions.current[index - 1] ?? field.current);
    setProblem(undefined);
    change(tags.filter((_, i) => i !== index));
  }

  return (
    <div data-slot="tags-input" className={cn("flex min-w-0 flex-col gap-xs wrap-anywhere", className)}>
      <Label htmlFor={inputId}>{label}</Label>
      {tags.length > 0 && (
        <ul aria-label={label} className="flex min-w-0 flex-wrap gap-xs">
          {tags.map((tag, i) => (
            <li key={tag} className="inline-flex min-w-0 max-w-full items-center gap-2xs rounded-md bg-surface-subtle ps-xs text-body-sm text-fg forced-colors:border">
              <span className="min-w-0 wrap-anywhere">{tag}</span>
              {name && <input type="hidden" name={name} value={tag} disabled={disabled} />}
              <Button type="button" ref={el => { actions.current[i] = el; }} variant="ghost" size="sm" iconOnly
                className="scroll-m-xs" disabled={disabled} aria-label={l.remove(tag)} onClick={() => remove(i)}
                onKeyDown={event => {
                  if (event.key !== "Backspace" && event.key !== "Delete") return;
                  event.preventDefault();
                  remove(i);
                }}>
                <PotteryIcon name="close" glyph={X} size="sm" />
              </Button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex min-w-0 flex-wrap items-start gap-xs">
        <div className="flex min-w-0 grow basis-[10rem] scroll-m-xs flex-col gap-2xs">
          <Input id={inputId} ref={field} className="scroll-m-xs" value={text} aria-invalid={problem === "limit" && !!feedback || undefined} disabled={disabled} aria-describedby={hintId + " " + feedbackId}
            onChange={event => { setText(event.currentTarget.value); setProblem(undefined); }}
            onPaste={event => {
              const raw = event.clipboardData.getData("text");
              if (!delimiter.test(raw)) return;
              event.preventDefault();
              const { selectionStart, selectionEnd } = event.currentTarget;
              add(text.slice(0, selectionStart ?? text.length) + raw + text.slice(selectionEnd ?? text.length));
            }}
            onKeyDown={event => {
              if (isComposing(event)) return;
              if (event.key === "Enter" || event.key === ",") {
                event.preventDefault();
                add(text);
              } else if (event.key === "Backspace" && !text && tags.length) {
                event.preventDefault();
                focusAfterEdit(actions.current[tags.length - 1]);
              }
            }} />
          <span id={feedbackId} role="status" className={feedback ? "text-label-sm text-danger-fg" : "sr-only"}>
            {feedback ?? l.count(tags.length)}
          </span>
        </div>
        <Button type="button" variant="secondary" disabled={disabled || !text.trim()} onClick={() => add(text)}>{l.add}</Button>
      </div>
      <p id={hintId} className="text-label-sm text-fg-subtle">{l.hint}</p>
    </div>
  );
}
