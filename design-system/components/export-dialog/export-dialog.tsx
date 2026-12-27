import * as React from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  CheckboxGroup,
  CheckboxGroupItem,
} from "@/components/ui/checkbox-group";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { useFormat, useLabels, useLocale } from "@/components/ui/pottery-provider";
import type { FormatLocale } from "@/lib/format";
import { cn } from "@/lib/utils";

/** The English text, for a product that builds its own set from it. Counts arrive formatted ("1,284"), so a label only places them. */
export const exportDialogLabels = {
  trigger: "Export",
  title: "Export",
  description: "Choose which rows and columns go into the file.",
  scopeLegend: "Rows",
  scopes: {
    page: "This page",
    filtered: "All search results",
    selected: "Selected rows",
  } as Record<string, string>,
  scopeCount: (count: string) => `${count} rows`,
  columnsLegend: "Columns",
  allColumns: "All columns",
  personal: "Personal data",
  columnsRequired: "Choose at least one column.",
  sensitiveLegend: "Personal data",
  sensitiveDescription:
    "The file includes personal data. Each export is recorded with its reason.",
  reason: "Why you're exporting",
  reasonPlaceholder: "For example, sending return labels to the courier",
  reasonRequired: "Enter why you're exporting this data.",
  password: "File password",
  passwordRule: "At least 8 characters, with letters and numbers",
  passwordInvalid: "Use at least 8 characters, with letters and numbers.",
  passwordConfirm: "Confirm password",
  passwordMismatch: "The passwords don't match. Enter the same password again.",
  cancel: "Cancel",
  submit: (count: string) => `Export ${count} rows`,
  exporting: "Exporting…",
  exportingStatus: (count: string) => `Making a file of ${count} rows…`,
  stop: "Stop",
  stopped: "Stopped exporting. Export again when you're ready.",
  failedTitle: "Couldn't make the file",
  failedDescription:
    "Check your connection and try again. Your choices are kept.",
  retry: "Try again",
  doneTitle: (count: string) => `Exported ${count} rows`,
  doneDescription: "The file is in your browser's downloads.",
  donePassword: "Enter the password you set when you open it.",
  downloadAgain: "Download again",
  close: "Close",
};

export type ExportDialogLabels = typeof exportDialogLabels;

const koreanLabels: ExportDialogLabels = {
  trigger: "내보내기",
  title: "내보내기",
  description: "파일에 넣을 행과 열을 골라요.",
  scopeLegend: "행",
  scopes: { page: "이 페이지", filtered: "검색 결과 전체", selected: "선택한 행" },
  scopeCount: (count) => `${count}건`,
  columnsLegend: "열",
  allColumns: "모든 열",
  personal: "개인정보",
  columnsRequired: "열을 하나 이상 골라 주세요.",
  sensitiveLegend: "개인정보",
  sensitiveDescription: "파일에 개인정보가 들어가요. 내보낼 때마다 사유와 함께 기록돼요.",
  reason: "내보내는 사유",
  reasonPlaceholder: "예: 택배사에 반품 송장 전달",
  reasonRequired: "이 데이터를 내보내는 사유를 입력해 주세요.",
  password: "파일 비밀번호",
  passwordRule: "문자와 숫자를 섞어 8자 이상",
  passwordInvalid: "문자와 숫자를 섞어 8자 이상으로 정해 주세요.",
  passwordConfirm: "비밀번호 확인",
  passwordMismatch: "비밀번호가 서로 달라요. 같은 비밀번호를 한 번 더 입력해 주세요.",
  cancel: "닫기",
  submit: (count) => `${count}건 내보내기`,
  exporting: "내보내는 중…",
  exportingStatus: (count) => `${count}건을 파일로 만들고 있어요…`,
  stop: "멈추기",
  stopped: "내보내기를 멈췄어요. 준비되면 다시 내보내요.",
  failedTitle: "파일을 만들지 못했어요",
  failedDescription: "연결 상태를 확인하고 다시 시도해 주세요. 고른 내용은 그대로 있어요.",
  retry: "다시 시도",
  doneTitle: (count) => `${count}건을 내보냈어요`,
  doneDescription: "파일은 브라우저의 다운로드 목록에 있어요.",
  donePassword: "파일을 열 때 정한 비밀번호를 입력해요.",
  downloadAgain: "다시 받기",
  close: "닫기",
};
const allLabels = { en: exportDialogLabels, ko: koreanLabels };

export interface ExportScope {
  /** `page`, `filtered` and `selected` have built-in names; any other value needs `label`. */
  value: "page" | "filtered" | "selected" | (string & {});
  /** How many rows this scope exports. A scope with 0 rows can't be chosen. */
  count: number;
  label?: string;
}

export interface ExportColumn {
  key: string;
  label: string;
  /** Checked when the dialog opens. Default true. */
  defaultSelected?: boolean;
  /** The column holds personal data: `sensitive` asks for a reason and a password only while one of these is checked. */
  personal?: boolean;
}

export interface ExportPasswordRule {
  /** Shown under the field, before anything is typed. Pass it with `check`, since the default describes the default rule. */
  hint?: string;
  /** The error when `check` fails. */
  invalid?: string;
  /** Default: at least 8 characters, with letters and numbers. */
  check?: (password: string) => boolean;
}

export interface ExportRequest {
  scope: string;
  /** The checked columns' keys, in the order `columns` lists them. */
  columns: string[];
  /** Set when `sensitive.reason` applies. */
  reason?: string;
  /** Set when `sensitive.password` applies: encrypt the file with it. */
  password?: string;
  /** Aborts when the person stops the export or closes the dialog. */
  signal: AbortSignal;
}

export interface ExportResult {
  /** Downloads the file again, for a browser that blocked the first download. */
  download?: () => void;
}

export interface ExportDialogProps {
  scopes: ExportScope[];
  columns: ExportColumn[];
  /** For personal data: ask why (`reason`) and set a file password (`password`). Off by default. */
  sensitive?: { reason?: boolean; password?: boolean | ExportPasswordRule };
  /** Make the file and start the download. Reject to show the failure; the dialog keeps every choice. */
  onExport: (request: ExportRequest) => Promise<ExportResult | void>;
  /** Default: `selected` when it has rows, else the first scope with rows. */
  defaultScope?: string;
  /** The button that opens the dialog. Default: a secondary button reading `labels.trigger`. */
  trigger?: React.ReactElement;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Language of the text and counts. Default: the PotteryProvider's or the page's. */
  locale?: FormatLocale;
  /** Built-in text, in the current language. Pass only the entries to change. */
  labels?: Partial<ExportDialogLabels>;
}

const defaultCheck = (password: string) =>
  password.length >= 8 && /\p{L}/u.test(password) && /\d/.test(password);

type Phase =
  | { name: "form" }
  | { name: "exporting" }
  | { name: "failed" }
  | { name: "stopped" }
  | { name: "done"; result: ExportResult | void };
type Errors = Partial<
  Record<"columns" | "reason" | "password" | "confirm", string>
>;

export function ExportDialog({
  trigger,
  open,
  defaultOpen,
  onOpenChange,
  labels,
  ...props
}: ExportDialogProps) {
  const locale = useLocale(props.locale);
  const l = useLabels(
    allLabels,
    { ...labels, scopes: { ...allLabels[locale].scopes, ...labels?.scopes } },
    locale,
  );
  return (
    <Dialog open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange}>
      <DialogTrigger render={trigger ?? <Button variant="secondary" />}>
        {(trigger?.props as { children?: React.ReactNode } | undefined)
          ?.children ?? l.trigger}
      </DialogTrigger>
      <DialogContent>
        <div data-slot="export-dialog">
          <ExportForm {...props} l={l} />
        </div>
      </DialogContent>
    </Dialog>
  );
}

type FlowOptions = Omit<ExportDialogProps, "trigger" | "open" | "defaultOpen" | "onOpenChange">;

/** Reuse validation, cancellation and status in a custom page, panel or dialog. */
export function useExportFlow({ scopes, columns, sensitive, onExport, defaultScope, locale, labels }: FlowOptions) {
  const l = useLabels(allLabels, labels, useLocale(locale));

  const firstWithRows =
    scopes.find((s) => s.value === "selected" && s.count > 0) ??
    scopes.find((s) => s.count > 0);
  const [scope, setScope] = React.useState(
    defaultScope ?? firstWithRows?.value ?? scopes[0]?.value,
  );
  const [selected, setSelected] = React.useState(() =>
    columns.filter((c) => c.defaultSelected !== false).map((c) => c.key),
  );
  const [reason, setReason] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [confirm, setConfirm] = React.useState("");
  const [errors, setErrors] = React.useState<Errors>({});
  const [phase, setPhase] = React.useState<Phase>({ name: "form" });
  const abort = React.useRef<AbortController | null>(null);
  const refs = {
    columns: React.useRef<HTMLDivElement>(null),
    reason: React.useRef<HTMLTextAreaElement>(null),
    password: React.useRef<HTMLInputElement>(null),
    confirm: React.useRef<HTMLInputElement>(null),
  };
  const doneRef = React.useRef<HTMLButtonElement>(null);
  const submitRef = React.useRef<HTMLButtonElement>(null);

  // Closing the dialog while the file is being made stops it.
  React.useEffect(() => () => abort.current?.abort(), []);
  React.useEffect(() => {
    if (phase.name === "done") doneRef.current?.focus();
  }, [phase.name]);

  const rule =
    typeof sensitive?.password === "object" ? sensitive.password : {};
  const hasPersonal = columns.some((c) => c.personal);
  const checkPassword = rule.check ?? defaultCheck;
  const asksSensitive =
    !!(sensitive?.reason || sensitive?.password) &&
    (!hasPersonal ||
      columns.some((c) => c.personal && selected.includes(c.key)));
  const asksReason = asksSensitive && !!sensitive?.reason;
  const asksPassword = asksSensitive && !!sensitive?.password;
  const count = scopes.find((s) => s.value === scope)?.count ?? 0;
  const busy = phase.name === "exporting";

  const validate = (): Errors => {
    const next: Errors = {};
    if (!columns.some(c => selected.includes(c.key))) next.columns = l.columnsRequired;
    if (asksReason && !reason.trim()) next.reason = l.reasonRequired;
    if (asksPassword) {
      if (!checkPassword(password))
        next.password = rule.invalid ?? l.passwordInvalid;
      else if (password !== confirm) next.confirm = l.passwordMismatch;
    }
    return next;
  };

  const submit = async (event?: React.FormEvent) => {
    event?.preventDefault();
    // React events pass through the dialog's portal: a form around the trigger would submit too.
    event?.stopPropagation();
    if (busy || abort.current || !scope || count <= 0) return;
    const next = validate();
    setErrors(next);
    const first = (["columns", "reason", "password", "confirm"] as const).find(
      (k) => next[k],
    );
    if (first) {
      const el = refs[first].current;
      (first === "columns"
        ? el?.querySelector<HTMLElement>("[role=checkbox]")
        : el
      )?.focus();
      return;
    }
    const controller = new AbortController();
    abort.current = controller;
    // The fields lock while the file is made; keep focus on the button that says so, not on a disabled field.
    submitRef.current?.focus();
    setPhase({ name: "exporting" });
    try {
      const ordered = columns
        .filter((c) => selected.includes(c.key))
        .map((c) => c.key);
      const result = await onExport({
        scope,
        columns: ordered,
        reason: asksReason ? reason.trim() : undefined,
        password: asksPassword ? password : undefined,
        signal: controller.signal,
      });
      if (!controller.signal.aborted) setPhase({ name: "done", result });
    } catch {
      if (!controller.signal.aborted) setPhase({ name: "failed" });
    } finally {
      if (abort.current === controller) abort.current = null;
    }
  };

  const stop = () => {
    abort.current?.abort();
    abort.current = null;
    setPhase({ name: "stopped" });
    // The Stop button is gone: focus goes to the button that starts the export again.
    submitRef.current?.focus();
  };

  return {
    phase, busy, scope, setScope, selected, setSelected, reason, setReason, password,
    setPassword, confirm, setConfirm, count, errors, setErrors, rule, checkPassword,
    asksSensitive, asksReason, asksPassword, submit, stop, refs, doneRef, submitRef,
  };
}

function ExportForm({ l, ...options }: Omit<FlowOptions, "labels"> & { l: ExportDialogLabels }) {
  const { scopes, columns, locale } = options;
  const id = React.useId();
  const { number: num } = useFormat({ locale });
  const {
    phase, busy, scope, setScope, selected, setSelected, reason, setReason, password,
    setPassword, confirm, setConfirm, count, errors, setErrors, rule, checkPassword,
    asksSensitive, asksReason, asksPassword, submit, stop, refs, doneRef, submitRef,
  } = useExportFlow({ ...options, labels: l });

  if (phase.name === "done") {
    const download = phase.result?.download;
    return (
      <>
        <DialogTitle>{l.title}</DialogTitle>
        <Alert tone="success" aria-labelledby={`${id}-done`} className="mt-md">
          <AlertTitle id={`${id}-done`}>{l.doneTitle(num(count))}</AlertTitle>
          <AlertDescription>
            {asksPassword
              ? `${l.doneDescription} ${l.donePassword}`
              : l.doneDescription}
          </AlertDescription>
        </Alert>
        <DialogFooter>
          {download && (
            <Button variant="secondary" onClick={download}>
              {l.downloadAgain}
            </Button>
          )}
          <DialogClose ref={doneRef} render={<Button />}>
            {l.close}
          </DialogClose>
        </DialogFooter>
      </>
    );
  }

  const describe = (...ids: (string | false | undefined)[]) =>
    ids.filter(Boolean).join(" ") || undefined;

  return (
    <form noValidate onSubmit={submit} aria-busy={busy || undefined}>
      <DialogTitle>{l.title}</DialogTitle>
      <DialogDescription>{l.description}</DialogDescription>

      <div className="mt-md flex flex-col gap-lg">
        <div
          role="group"
          aria-labelledby={`${id}-scope`}
          className="flex flex-col gap-xs"
        >
          <span id={`${id}-scope`} className="text-body-sm font-medium text-fg">
            {l.scopeLegend}
          </span>
          <RadioGroup
            value={scope}
            onValueChange={(v) => setScope(v as string)}
            disabled={busy}
            aria-labelledby={`${id}-scope`}
          >
            {scopes.map((s) => {
              const label = s.label ?? l.scopes[s.value] ?? s.value;
              const count = l.scopeCount(num(s.count));
              // Name the radio directly. Following the wrapping label back to
              // the radio can crash Firefox during accessible-name checks.
              return (
                <RadioGroupItem
                  key={s.value}
                  value={s.value}
                  disabled={s.count === 0}
                  aria-label={`${label} ${count}`}
                >
                  <span className="flex min-w-0 flex-wrap gap-x-xs wrap-anywhere">
                    <span className={cn(s.count === 0 && "text-fg-disabled")}>{label}</span>{" "}
                    <span className="text-fg-subtle">{count}</span>
                  </span>
                </RadioGroupItem>
              );
            })}
          </RadioGroup>
        </div>

        <div
          ref={refs.columns}
          role="group"
          aria-labelledby={`${id}-columns`}
          aria-describedby={describe(errors.columns && `${id}-columns-error`)}
          className="flex flex-col gap-xs"
        >
          <span
            id={`${id}-columns`}
            className="text-body-sm font-medium text-fg"
          >
            {l.columnsLegend}
          </span>
          <CheckboxGroup
            value={selected}
            onValueChange={(v) => {
              setSelected(v);
              if (v.length) setErrors((e) => ({ ...e, columns: undefined }));
            }}
            allValues={columns.map((c) => c.key)}
            disabled={busy}
            aria-labelledby={`${id}-columns`}
          >
            <div className="grid grid-cols-1 gap-x-md gap-y-xs md:grid-cols-2">
              <label className="flex items-center gap-xs text-body-sm font-medium text-fg md:col-span-2">
                <Checkbox parent size="lg" />
                {l.allColumns}
              </label>
              {columns.map((c) => (
                <CheckboxGroupItem key={c.key} value={c.key} size="lg">
                  <span>{c.label}</span>{" "}
                  {c.personal && (
                    <span className="text-label-sm text-fg-subtle">
                      {l.personal}
                    </span>
                  )}
                </CheckboxGroupItem>
              ))}
            </div>
          </CheckboxGroup>
          {errors.columns && (
            <p
              id={`${id}-columns-error`}
              className="text-label-sm text-danger-fg"
            >
              {errors.columns}
            </p>
          )}
        </div>

        {asksSensitive && (
          <div
            role="group"
            aria-labelledby={`${id}-sensitive`}
            aria-describedby={`${id}-sensitive-desc`}
            className="flex flex-col gap-md border-t border-line pt-lg"
          >
            <div className="flex flex-col gap-3xs">
              <span
                id={`${id}-sensitive`}
                className="text-body-sm font-medium text-fg"
              >
                {l.sensitiveLegend}
              </span>
              <span
                id={`${id}-sensitive-desc`}
                className="text-label-sm text-fg-subtle"
              >
                {l.sensitiveDescription}
              </span>
            </div>
            {asksReason && (
              <div className="flex flex-col gap-2xs">
                <label
                  htmlFor={`${id}-reason`}
                  className="text-body-sm font-medium text-fg"
                >
                  {l.reason}
                </label>
                <Textarea
                  autoGrow
                  ref={refs.reason}
                  id={`${id}-reason`}
                  value={reason}
                  onChange={(e) => {
                    setReason(e.target.value);
                    if (e.target.value.trim())
                      setErrors((x) => ({ ...x, reason: undefined }));
                  }}
                  placeholder={l.reasonPlaceholder}
                  required
                  disabled={busy}
                  aria-invalid={errors.reason ? true : undefined}
                  aria-describedby={describe(
                    errors.reason && `${id}-reason-error`,
                  )}
                  rows={2}
                />
                {errors.reason && (
                  <p
                    id={`${id}-reason-error`}
                    className="text-label-sm text-danger-fg"
                  >
                    {errors.reason}
                  </p>
                )}
              </div>
            )}
            {asksPassword && (
              <div className="grid grid-cols-1 gap-md md:grid-cols-2">
                <div className="flex flex-col gap-2xs">
                  <label
                    htmlFor={`${id}-password`}
                    className="text-body-sm font-medium text-fg"
                  >
                    {l.password}
                  </label>
                  <Input
                    ref={refs.password}
                    id={`${id}-password`}
                    type="password"
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => {
                      const next = e.target.value;
                      setPassword(next);
                      setErrors((x) => ({
                        ...x,
                        password: checkPassword(next) ? undefined : x.password,
                        confirm: next === confirm ? undefined : x.confirm,
                      }));
                    }}
                    required
                    disabled={busy}
                    aria-invalid={errors.password ? true : undefined}
                    aria-describedby={describe(
                      `${id}-password-rule`,
                      errors.password && `${id}-password-error`,
                    )}
                  />
                  <p
                    id={`${id}-password-rule`}
                    className="text-label-sm text-fg-subtle"
                  >
                    {rule.hint ?? l.passwordRule}
                  </p>
                  {errors.password && (
                    <p
                      id={`${id}-password-error`}
                      className="text-label-sm text-danger-fg"
                    >
                      {errors.password}
                    </p>
                  )}
                </div>
                <div className="flex flex-col gap-2xs">
                  <label
                    htmlFor={`${id}-confirm`}
                    className="text-body-sm font-medium text-fg"
                  >
                    {l.passwordConfirm}
                  </label>
                  <Input
                    ref={refs.confirm}
                    id={`${id}-confirm`}
                    type="password"
                    autoComplete="new-password"
                    value={confirm}
                    onChange={(e) => {
                      setConfirm(e.target.value);
                      if (e.target.value === password)
                        setErrors((x) => ({ ...x, confirm: undefined }));
                    }}
                    required
                    disabled={busy}
                    aria-invalid={errors.confirm ? true : undefined}
                    aria-describedby={describe(
                      errors.confirm && `${id}-confirm-error`,
                    )}
                  />
                  {errors.confirm && (
                    <p
                      id={`${id}-confirm-error`}
                      className="text-label-sm text-danger-fg"
                    >
                      {errors.confirm}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {phase.name === "exporting" && (
          <div className="flex items-center gap-xs text-body-sm text-fg-subtle">
            <Spinner size="sm" label={l.exporting} />
            <span>{l.exportingStatus(num(count))}</span>
          </div>
        )}
        {phase.name === "stopped" && (
          <Alert tone="info" aria-labelledby={`${id}-stopped`}>
            <AlertTitle id={`${id}-stopped`}>{l.stopped}</AlertTitle>
          </Alert>
        )}
        {phase.name === "failed" && (
          <Alert tone="danger" aria-labelledby={`${id}-failed`}>
            <AlertTitle id={`${id}-failed`}>{l.failedTitle}</AlertTitle>
            <AlertDescription>{l.failedDescription}</AlertDescription>
          </Alert>
        )}
      </div>

      <DialogFooter>
        {busy ? (
          <Button type="button" variant="secondary" onClick={stop}>
            {l.stop}
          </Button>
        ) : (
          <DialogClose render={<Button variant="secondary" />}>
            {l.cancel}
          </DialogClose>
        )}
        <Button
          ref={submitRef}
          type="submit"
          disabled={busy || count === 0}
          focusableWhenDisabled
        >
          {busy
            ? l.exporting
            : phase.name === "failed"
              ? l.retry
              : l.submit(num(count))}
        </Button>
      </DialogFooter>
    </form>
  );
}
