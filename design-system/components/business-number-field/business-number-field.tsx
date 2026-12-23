import * as React from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useLabels } from "@/components/ui/pottery-provider";
import { cn } from "@/lib/utils";

const defaultLabels = {
  label: "Business registration number",
  hint: "10 digits, as on the business registration certificate",
  incomplete: "Enter all 10 digits of the business registration number.",
  checksum: "This number isn't a valid business registration number. Check it against the certificate.",
  verify: "Check status",
  verifying: "Checking the business status…",
  active: "Active business",
  suspended: "This business is temporarily closed.",
  closed: "This business has closed.",
  unregistered: "The National Tax Service has no business with this number.",
  verifyFailed: "Couldn't check the business status. Try again.",
};
const koreanLabels: typeof defaultLabels = {
  label: "사업자등록번호",
  hint: "사업자등록증에 적힌 숫자 10자리",
  incomplete: "사업자등록번호 10자리를 모두 입력해 주세요.",
  checksum: "올바른 사업자등록번호가 아니에요. 사업자등록증의 번호와 같은지 확인해 주세요.",
  verify: "상태 조회",
  verifying: "사업자 상태를 조회하고 있어요…",
  active: "계속사업자예요.",
  suspended: "휴업 중인 사업자예요.",
  closed: "폐업한 사업자예요.",
  unregistered: "국세청에 등록되지 않은 번호예요.",
  verifyFailed: "사업자 상태를 조회하지 못했어요. 다시 시도해 주세요.",
};
const allLabels = { en: defaultLabels, ko: koreanLabels };

/** Keeps the digits only, ten at most. */
export function businessNumberDigits(text: string): string {
  return text.replace(/\D/g, "").slice(0, 10);
}

/** "1234567890" → "123-45-67890"; a shorter input is formatted as far as it goes ("12345" → "123-45"). */
export function formatBusinessNumber(text: string): string {
  const d = businessNumberDigits(text);
  return [d.slice(0, 3), d.slice(3, 5), d.slice(5)].filter(Boolean).join("-");
}

const WEIGHTS = [1, 3, 7, 1, 3, 7, 1, 3, 5];

/** Whether ten digits, not all zero, pass the National Tax Service check digit. It says nothing about whether the business exists. */
export function isValidBusinessNumber(text: string): boolean {
  const d = text.replace(/\D/g, "");
  if (d.length !== 10 || /^0+$/.test(d)) return false;
  const n = [...d].map(Number);
  let sum = WEIGHTS.reduce((total, w, i) => total + n[i] * w, 0);
  sum += Math.floor((n[8] * 5) / 10);
  return (10 - (sum % 10)) % 10 === n[9];
}

/** The status the product's lookup found. `message` replaces the built-in sentence for that status. */
export interface BusinessVerifyResult {
  status: "active" | "suspended" | "closed" | "unregistered";
  message?: React.ReactNode;
}

export interface BusinessNumberFieldProps {
  /** The digits only ("1234567890"); the field shows them as 123-45-67890. */
  value: string;
  /** Called with the digits only, ten at most. */
  onChange: (digits: string) => void;
  /**
   * Optional. Looks the number's status up (the National Tax Service API, through the product's server) and
   * resolves to it. With it, a Check status button shows once the number is valid.
   */
  onVerify?: (digits: string) => Promise<BusinessVerifyResult>;
  /** The label. Defaults to `labels.label`. */
  label?: React.ReactNode;
  id?: string;
  name?: string;
  /** An error from the form (a required field left empty). The field's own checks come first. */
  error?: React.ReactNode;
  invalid?: boolean;
  disabled?: boolean;
  required?: boolean;
  /** Called on blur with whether the digits pass the check digit. */
  onValidityChange?: (valid: boolean) => void;
  className?: string;
  /** Built-in text, in the current language. Pass only the entries to change. */
  labels?: Partial<typeof defaultLabels>;
}

type Check = { state: "none" } | { state: "verifying" } | { state: "done"; result: BusinessVerifyResult } | { state: "failed" };

const TONE: Record<BusinessVerifyResult["status"], string> = { active: "text-success-fg", suspended: "text-warning-fg", closed: "text-danger-fg", unregistered: "text-danger-fg" };

/**
 * A Korean business registration number (사업자등록번호): ten digits shown as 000-00-00000, the check digit
 * tested when the field loses focus. Looking up whether the business is open is the product's `onVerify`.
 */
export function BusinessNumberField({ value, onChange, onVerify, label, id, name, error, invalid, disabled, required, onValidityChange, className, labels }: BusinessNumberFieldProps) {
  const l = useLabels(allLabels, labels);
  const digits = businessNumberDigits(value);
  const [problem, setProblem] = React.useState<"incomplete" | "checksum" | null>(null);
  const [check, setCheck] = React.useState<Check>({ state: "none" });
  const request = React.useRef(0);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const caret = React.useRef<{ digits: number; pastHyphen: boolean } | null>(null);
  const [, restoreCaret] = React.useReducer((n: number) => n + 1, 0);
  // A form reset or a different record can replace the number without an input event.
  const [checked, setChecked] = React.useState(digits);
  if (checked !== digits) {
    setChecked(digits);
    setCheck({ state: "none" });
    if (!digits || isValidBusinessNumber(digits)) setProblem(null);
  }
  React.useLayoutEffect(() => () => { request.current += 1; }, [digits]);

  // Put the caret back after the same number of digits once the hyphens move.
  React.useLayoutEffect(() => {
    const input = inputRef.current;
    if (caret.current == null || !input || document.activeElement !== input) return;
    let seen = 0;
    let at = 0;
    while (at < input.value.length && seen < caret.current.digits) if (/\d/.test(input.value[at++])) seen++;
    if (caret.current.pastHyphen && input.value[at] === "-") at++;
    input.setSelectionRange(at, at);
    caret.current = null;
  });

  const change = (text: string, event: Event) => {
    const input = inputRef.current;
    const before = input?.selectionStart ?? text.length;
    const next = businessNumberDigits(text);
    // Deleting only a hyphen changes no digit, so the parent does not render: render here, or React puts the
    // old text back with the caret at the end. Delete then steps over the hyphen, as Backspace does.
    const same = next === digits;
    caret.current = { digits: businessNumberDigits(text.slice(0, before)).length, pastHyphen: same && (event as InputEvent).inputType === "deleteContentForward" };
    if (same) restoreCaret();
    onChange(next);
  };

  const blur = () => {
    const valid = isValidBusinessNumber(digits);
    setProblem(digits.length === 0 || valid ? null : digits.length < 10 ? "incomplete" : "checksum");
    onValidityChange?.(valid);
  };

  const verify = async () => {
    if (!onVerify) return;
    const current = ++request.current;
    setCheck({ state: "verifying" });
    try {
      const result = await onVerify(digits);
      if (current === request.current) setCheck({ state: "done", result });
    } catch {
      if (current === request.current) setCheck({ state: "failed" });
    }
  };

  const shownError = problem ? l[problem] : error;
  const canVerify = onVerify != null && isValidBusinessNumber(digits) && problem == null;
  const status =
    check.state === "verifying" ? l.verifying
    : check.state === "failed" ? l.verifyFailed
    : check.state === "done" ? (check.result.message ?? l[check.result.status])
    : null;

  return (
    <Field data-slot="business-number-field" invalid={invalid || problem != null} disabled={disabled} className={cn("@container flex min-w-0 flex-col gap-2xs", className)}>
      <FieldLabel>{label ?? l.label}</FieldLabel>
      <div className="flex min-w-0 flex-wrap items-start gap-xs @max-[16rem]:[&>input]:px-2xs">
        <Input
          ref={inputRef}
          id={id}
          name={name}
          inputMode="numeric"
          autoComplete="off"
          aria-required={required || undefined}
          placeholder="000-00-00000"
          value={formatBusinessNumber(digits)}
          onValueChange={(text, details) => change(text, details.event)}
          onBlur={blur}
          className="grow basis-[calc(12ch+2*var(--spacing-sm)+2px)] tabular-nums"
        />
        {onVerify != null && (
          <Button variant="secondary" disabled={!canVerify || check.state === "verifying"} focusableWhenDisabled onClick={() => void verify()}>
            {l.verify}
          </Button>
        )}
      </div>
      <FieldDescription>{l.hint}</FieldDescription>
      {shownError != null && <FieldError match>{shownError}</FieldError>}
      {onVerify != null && (
        // Always present, so the result is announced when it arrives.
        <p role="status" data-slot="business-number-field-status" data-status={check.state === "done" ? check.result.status : check.state} className={cn("text-label-sm", check.state === "done" ? TONE[check.result.status] : check.state === "failed" ? "text-danger-fg" : "text-fg-subtle", status == null && "sr-only")}>
          {status}
        </p>
      )}
    </Field>
  );
}
