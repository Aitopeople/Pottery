import * as React from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { FileUpload, validateFiles, type FileUploadProps } from "@/components/ui/file-upload";
import { Spinner } from "@/components/ui/spinner";
import { useFormat, useLabels, useLocale } from "@/components/ui/pottery-provider";
import type { FormatLocale } from "@/lib/format";

/** Counts arrive formatted for the locale ("1,284"), so a label only places them. */
/** The English text, for a product that builds its own set from it. */
export const importDialogLabels = {
  trigger: "Import",
  title: "Import",
  description: "Add rows in bulk from a file.",
  templateStep: "Fill in the template",
  templateHint:
    "Keep the template's columns as they are, and add one row per record.",
  downloadTemplate: "Download template",
  downloadingTemplate: "Downloading…",
  templateFailed: "Couldn't download the template. Try again.",
  fileStep: "Choose the file",
  fileRequired: "Choose a file to import.",
  cancel: "Close",
  submit: "Import file",
  importing: "Importing…",
  importingStatus: (fileName: string) => `Importing ${fileName}…`,
  stop: "Stop",
  stopped:
    "Stopped importing. Some rows may already be saved, so check the list before importing again.",
  failedTitle: "Couldn't upload the file",
  failedDescription:
    "Check your connection and try again. The file is still chosen.",
  retry: "Try again",
  unreadableTitle: "Couldn't read this file",
  unreadableDescription:
    "Download the template, copy your rows into it, and import that file.",
  emptyTitle: "The file has no rows to import",
  emptyDescription:
    "Add rows under the template's header row, then import the file again.",
  successTitle: (succeeded: string) => `Imported ${succeeded} rows`,
  partialTitle: (succeeded: string, failed: string) =>
    `Imported ${succeeded} rows. ${failed} rows weren't imported`,
  allFailedTitle: (failed: string) =>
    `None of the ${failed} rows were imported`,
  failuresDescription:
    "Download the failed rows to see why each one failed. Fix them in that file and import it.",
  downloadFailures: "Download failed rows",
  downloadFailuresFailed: "Couldn't download the failed rows. Try again.",
  importAnother: "Import another file",
  close: "Close",
  /** FileUpload's own text, for the drop zone. */
  fileUpload: undefined as FileUploadProps["labels"],
};

export type ImportDialogLabels = typeof importDialogLabels;

const korean: ImportDialogLabels = {
  trigger: "가져오기",
  title: "가져오기",
  description: "파일로 여러 행을 한 번에 추가해요.",
  templateStep: "양식 채우기",
  templateHint: "양식의 열은 그대로 두고, 한 행에 한 건씩 적어요.",
  downloadTemplate: "양식 내려받기",
  downloadingTemplate: "내려받는 중…",
  templateFailed: "양식을 내려받지 못했어요. 다시 시도해 주세요.",
  fileStep: "파일 고르기",
  fileRequired: "가져올 파일을 골라 주세요.",
  cancel: "닫기",
  submit: "파일 가져오기",
  importing: "가져오는 중…",
  importingStatus: (fileName) => `${fileName} 가져오는 중…`,
  stop: "멈추기",
  stopped:
    "가져오기를 멈췄어요. 이미 저장된 행이 있을 수 있으니 목록을 확인하고 다시 가져와 주세요.",
  failedTitle: "파일을 올리지 못했어요",
  failedDescription:
    "연결 상태를 확인하고 다시 시도해 주세요. 고른 파일은 그대로 있어요.",
  retry: "다시 시도",
  unreadableTitle: "파일을 읽지 못했어요",
  unreadableDescription:
    "양식을 내려받아 행을 옮겨 적은 뒤, 그 파일을 가져와 주세요.",
  emptyTitle: "파일에 가져올 행이 없어요",
  emptyDescription: "양식의 머리글 아래에 행을 적고 다시 가져와 주세요.",
  successTitle: (succeeded) => `${succeeded}건을 가져왔어요`,
  partialTitle: (succeeded, failed) =>
    `${succeeded}건을 가져왔어요. ${failed}건은 가져오지 못했어요`,
  allFailedTitle: (failed) => `${failed}건 모두 가져오지 못했어요`,
  failuresDescription:
    "실패한 행을 내려받으면 행마다 사유가 적혀 있어요. 그 파일에서 고친 뒤 가져와 주세요.",
  downloadFailures: "실패한 행 내려받기",
  downloadFailuresFailed: "실패한 행을 내려받지 못했어요. 다시 시도해 주세요.",
  importAnother: "다른 파일 가져오기",
  close: "닫기",
  fileUpload: undefined,
};
const text = { en: importDialogLabels, ko: korean };

/** What the product reports after reading and saving the file. */
export type ImportResult =
  | {
      succeeded: number;
      failed: number;
      /** Downloads the rows that failed, each with its reason. */
      downloadFailures?: () => void | Promise<void>;
    }
  /** The file itself couldn't be read: the wrong format, a broken file, or not the template. */
  | { unreadable: true; detail?: React.ReactNode };

export interface ImportDialogProps {
  /** Read the file, save its rows, and report how many succeeded and failed. Reject when the upload itself fails. */
  onImport: (
    file: File,
    options: { signal: AbortSignal },
  ) => Promise<ImportResult>;
  /** Starts the template download. Without it, the template step is left out. */
  onDownloadTemplate?: () => void | Promise<void>;
  /** File types the picker offers, as for `<input accept>`: `.xlsx,.csv`. */
  accept?: string;
  maxSizeMB?: number;
  /** A file already chosen when the dialog opens, e.g. one dropped on the page. */
  defaultFile?: File;
  /** The button that opens the dialog. Default: a secondary button reading `labels.trigger`. */
  trigger?: React.ReactElement;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Language for counts. Default: the page's. */
  locale?: FormatLocale;
  /** Built-in text, in the current language. Pass only the entries to change. */
  labels?: Partial<ImportDialogLabels>;
}

type Notice = "required" | "stopped" | "failed" | "unreadable" | "empty" | null;
type Phase =
  | { name: "pick"; notice: Notice; detail?: React.ReactNode }
  | { name: "importing" }
  | {
      name: "result";
      succeeded: number;
      failed: number;
      downloadFailures?: () => void | Promise<void>;
    };

export function ImportDialog({
  trigger,
  open,
  defaultOpen,
  onOpenChange,
  labels,
  ...props
}: ImportDialogProps) {
  const locale = useLocale(props.locale);
  const l = useLabels(text, labels, locale);
  return (
    <Dialog open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange}>
      <DialogTrigger render={trigger ?? <Button variant="secondary" />}>
        {(trigger?.props as { children?: React.ReactNode } | undefined)
          ?.children ?? l.trigger}
      </DialogTrigger>
      <DialogContent>
        <div data-slot="import-dialog">
          <ImportFlow {...props} l={l} />
        </div>
      </DialogContent>
    </Dialog>
  );
}

type FlowOptions = Omit<ImportDialogProps, "trigger" | "open" | "defaultOpen" | "onOpenChange">;

/** Reuse validation, cancellation and status in a custom page, panel or dialog. */
export function useImportFlow({ onImport, accept, maxSizeMB, defaultFile, locale, labels }: FlowOptions) {
  const l = useLabels(text, labels, useLocale(locale));

  const [initial] = React.useState(() =>
    validateFiles(defaultFile ? [defaultFile] : [], { accept, maxSizeMB, labels: l.fileUpload, locale }),
  );
  const [file, setFile] = React.useState<File | undefined>(initial.accepted[0]);
  const [fileError, setFileError] = React.useState(initial.error);
  const [phase, setPhase] = React.useState<Phase>({
    name: "pick",
    notice: null,
  });
  // A new key remounts FileUpload empty, with focus on its drop zone.
  const [pickKey, setPickKey] = React.useState(0);
  const [template, setTemplate] = React.useState<"idle" | "pending" | "failed">(
    "idle",
  );
  const [failures, setFailures] = React.useState<"idle" | "pending" | "failed">(
    "idle",
  );
  const abort = React.useRef<AbortController | null>(null);
  const zone = React.useRef<HTMLDivElement>(null);
  const submitRef = React.useRef<HTMLButtonElement>(null);
  const resultRef = React.useRef<HTMLButtonElement>(null);

  // Closing the dialog while uploading stops it.
  React.useEffect(() => () => abort.current?.abort(), []);
  React.useEffect(() => {
    if (phase.name === "result") resultRef.current?.focus();
  }, [phase.name]);
  // After the file is cleared (another file, or one that couldn't be read), focus goes to the empty drop zone.
  React.useEffect(() => {
    if (pickKey > 0)
      zone.current?.querySelector<HTMLElement>("[role=button]")?.focus();
  }, [pickKey]);

  const busy = phase.name === "importing";

  const pickAgain = (notice: Notice, detail?: React.ReactNode) => {
    setFile(undefined);
    setPickKey((k) => k + 1);
    setPhase({ name: "pick", notice, detail });
  };

  const submit = async () => {
    if (busy || abort.current) return;
    if (!file) {
      if (!fileError) setPhase({ name: "pick", notice: "required" });
      zone.current?.querySelector<HTMLElement>("[role=button]")?.focus();
      return;
    }
    const { error } = validateFiles([file], { accept, maxSizeMB, labels: l.fileUpload, locale });
    if (error) {
      setFileError(error);
      pickAgain(null);
      return;
    }
    const controller = new AbortController();
    abort.current = controller;
    setPhase({ name: "importing" });
    try {
      const result = await onImport(file, { signal: controller.signal });
      if (controller.signal.aborted) return;
      if ("unreadable" in result) pickAgain("unreadable", result.detail);
      else if (result.succeeded + result.failed === 0) pickAgain("empty");
      else {
        setFailures("idle");
        setPhase({
          name: "result",
          succeeded: result.succeeded,
          failed: result.failed,
          downloadFailures: result.downloadFailures,
        });
      }
    } catch {
      if (!controller.signal.aborted)
        setPhase({ name: "pick", notice: "failed" });
    } finally {
      if (abort.current === controller) abort.current = null;
    }
  };

  const stop = () => {
    abort.current?.abort();
    abort.current = null;
    setPhase({ name: "pick", notice: "stopped" });
    // The Stop button is gone: focus goes to the button that imports again.
    submitRef.current?.focus();
  };

  const run = async (
    action: () => void | Promise<void>,
    set: (s: "idle" | "pending" | "failed") => void,
  ) => {
    set("pending");
    try {
      await action();
      set("idle");
    } catch {
      set("failed");
    }
  };

  const chooseFile = (next?: File) => {
    if (busy) return;
    setFileError(undefined);
    setFile(next);
    setPhase({ name: "pick", notice: null });
  };
  return {
    phase, busy, file, fileError, chooseFile, pickAgain, pickKey, template, setTemplate,
    failures, setFailures, submit, stop, run, zone, submitRef, resultRef,
  };
}

function ImportFlow({ l, ...options }: Omit<FlowOptions, "labels"> & { l: ImportDialogLabels }) {
  const { accept, maxSizeMB, onDownloadTemplate, locale } = options;
  const id = React.useId();
  const { number: num } = useFormat({ locale });
  const {
    phase, busy, file, fileError, chooseFile, pickAgain, pickKey, template, setTemplate,
    failures, setFailures, submit, stop, run, zone, submitRef, resultRef,
  } = useImportFlow({ ...options, labels: l });

  if (phase.name === "result") {
    const { succeeded, failed, downloadFailures } = phase;
    const tone =
      failed === 0 ? "success" : succeeded === 0 ? "danger" : "warning";
    const title =
      failed === 0
        ? l.successTitle(num(succeeded))
        : succeeded === 0
          ? l.allFailedTitle(num(failed))
          : l.partialTitle(num(succeeded), num(failed));
    return (
      <>
        <DialogTitle>{l.title}</DialogTitle>
        <Alert tone={tone} aria-labelledby={`${id}-result`} className="mt-md">
          <AlertTitle id={`${id}-result`}>{title}</AlertTitle>
          {failed > 0 && downloadFailures && (
            <AlertDescription>{l.failuresDescription}</AlertDescription>
          )}
        </Alert>
        {failures === "failed" && (
          <p role="alert" className="mt-xs text-label-sm text-danger-fg">
            {l.downloadFailuresFailed}
          </p>
        )}
        <DialogFooter>
          {failed === 0 ? (
            <DialogClose ref={resultRef} render={<Button />}>
              {l.close}
            </DialogClose>
          ) : (
            <>
              <DialogClose render={<Button variant="secondary" />}>
                {l.close}
              </DialogClose>
              <Button
                ref={downloadFailures ? undefined : resultRef}
                variant="secondary"
                onClick={() => pickAgain(null)}
              >
                {l.importAnother}
              </Button>
              {downloadFailures && (
                <Button
                  ref={resultRef}
                  disabled={failures === "pending"}
                  focusableWhenDisabled
                  onClick={() => run(downloadFailures, setFailures)}
                >
                  {l.downloadFailures}
                </Button>
              )}
            </>
          )}
        </DialogFooter>
      </>
    );
  }

  const notice = phase.name === "pick" ? phase.notice : null;
  const alerts: Partial<
    Record<
      NonNullable<Notice>,
      { tone: "danger" | "info"; title: string; description?: React.ReactNode }
    >
  > = {
    stopped: { tone: "info", title: l.stopped },
    failed: {
      tone: "danger",
      title: l.failedTitle,
      description: l.failedDescription,
    },
    unreadable: {
      tone: "danger",
      title: l.unreadableTitle,
      description:
        (phase.name === "pick" && phase.detail) || l.unreadableDescription,
    },
    empty: {
      tone: "danger",
      title: l.emptyTitle,
      description: l.emptyDescription,
    },
  };
  const shown = notice ? alerts[notice] : undefined;

  return (
    <>
      <DialogTitle>{l.title}</DialogTitle>
      <DialogDescription>{l.description}</DialogDescription>

      <div className="mt-md flex flex-col gap-lg">
        {onDownloadTemplate && (
          <section
            aria-labelledby={`${id}-template`}
            className="flex flex-col items-start gap-xs"
          >
            <h3
              id={`${id}-template`}
              className="text-body-sm font-medium text-fg"
            >
              {`1. ${l.templateStep}`}
            </h3>
            <p className="text-label-sm text-fg-subtle">{l.templateHint}</p>
            <Button
              variant="secondary"
              size="sm"
              disabled={busy || template === "pending"}
              focusableWhenDisabled
              onClick={() => run(onDownloadTemplate, setTemplate)}
            >
              {template === "pending"
                ? l.downloadingTemplate
                : l.downloadTemplate}
            </Button>
            {template === "failed" && (
              <p role="alert" className="text-label-sm text-danger-fg">
                {l.templateFailed}
              </p>
            )}
          </section>
        )}

        <section
          ref={zone}
          aria-labelledby={`${id}-file`}
          className="flex flex-col gap-xs"
        >
          <h3 id={`${id}-file`} className="text-body-sm font-medium text-fg">
            {onDownloadTemplate ? `2. ${l.fileStep}` : l.fileStep}
          </h3>
          {busy && file ? (
            <div className="flex items-center gap-xs rounded-md border border-line px-sm py-xs text-body-sm text-fg">
              <Spinner size="sm" label={l.importing} />
              <span className="min-w-0 wrap-anywhere">{l.importingStatus(file.name)}</span>
            </div>
          ) : (
            <FileUpload
              key={pickKey}
              accept={accept}
              maxSizeMB={maxSizeMB}
              multiple={false}
              defaultFiles={file ? [file] : undefined}
              onFilesChange={files => chooseFile(files[0])}
              labels={l.fileUpload}
            />
          )}
          {(fileError || notice === "required") && (
            <p
              id={`${id}-required`}
              role="alert"
              aria-labelledby={`${id}-required`}
              className="text-label-sm text-danger-fg"
            >
              {fileError ?? l.fileRequired}
            </p>
          )}
        </section>

        {shown && (
          <Alert tone={shown.tone} aria-labelledby={`${id}-notice`}>
            <AlertTitle id={`${id}-notice`}>{shown.title}</AlertTitle>
            {shown.description && (
              <AlertDescription>{shown.description}</AlertDescription>
            )}
          </Alert>
        )}
      </div>

      <DialogFooter>
        {busy ? (
          <Button variant="secondary" onClick={stop}>
            {l.stop}
          </Button>
        ) : (
          <DialogClose render={<Button variant="secondary" />}>
            {l.cancel}
          </DialogClose>
        )}
        <Button
          ref={submitRef}
          disabled={busy}
          focusableWhenDisabled
          onClick={submit}
        >
          {busy ? l.importing : notice === "failed" ? l.retry : l.submit}
        </Button>
      </DialogFooter>
    </>
  );
}
