import { X } from "lucide-react";
import { PotteryIcon } from "@/lib/pottery-icons";
import * as React from "react";
import { FormValue, useFormReset } from "@/components/ui/form-value";
import { useLabels } from "@/components/ui/pottery-provider";
import { formatLocale, type FormatLocale } from "@/lib/format";
import { cn } from "@/lib/utils";

const defaultLabels = {
  prompt: "Drop files here or click to choose",
  anyType: "Any file type",
  maxSize: (mb: number) => `Up to ${mb} MB`,
  tooBig: (names: string, mb: number) => `${names}: larger than ${mb} MB`,
  count: (max: number) => `Select up to ${max} files.`,
  total: (mb: number) => `Keep the total within ${mb} MB.`,
  duplicate: "This file has already been selected.",
  tooMany: "Choose only one file.",
  wrongType: (names: string, accept: string) => `${names}: choose a file of type ${accept}.`,
  remove: (name: string) => `Remove ${name}`,
};
const koreanLabels: typeof defaultLabels = {
  prompt: "파일을 끌어다 놓거나 눌러서 고르세요",
  anyType: "모든 형식",
  maxSize: (mb) => `최대 ${mb}MB`,
  tooBig: (names, mb) => `${names}: ${mb}MB보다 커요.`,
  count: max => `파일은 최대 ${max}개까지 선택할 수 있어요.`,
  total: mb => `전체 용량을 ${mb}MB 이내로 줄여 주세요.`,
  duplicate: "이미 선택한 파일이에요.",
  tooMany: "파일을 한 개만 선택해 주세요.",
  wrongType: (names, accept) => `${names}: ${accept} 형식을 선택해 주세요.`,
  remove: (name) => `${name} 삭제`,
};
const allLabels = { en: defaultLabels, ko: koreanLabels };

export interface FileUploadProps {
  accept?: string;
  multiple?: boolean;
  maxSizeMB?: number;
  maxFiles?: number;
  maxTotalMB?: number;
  fileKey?: (file: File) => string;
  files?: File[];
  renderFile?: (file: File, index: number) => React.ReactNode;
  onFilesDelta?: (change: { added: File[]; removed: File[]; files: File[]; reason: "add" | "remove" | "reset" }) => void;
  onFilesChange?: (files: File[]) => void;
  /** Files already attached when the form opens. They skip new-file checks. */
  defaultFiles?: File[];
  /** Submits the listed files with the form around it, under this name. */
  name?: string;
  /** The form cannot be submitted without a file. */
  required?: boolean;
  autoFocus?: boolean;
  /** Takes no new files and keeps the listed ones. A disabled fieldset around it does the same. */
  disabled?: boolean;
  /** Built-in text, in the current language. Pass only the entries to change. */
  labels?: Partial<typeof defaultLabels>;
  className?: string;
}

const formatSize = (bytes: number) => {
  if (bytes < 1024) return bytes + " B";
  const kilobytes = Math.round(bytes / 1024);
  return kilobytes < 1024 ? kilobytes + " KB" : (bytes / 1024 / 1024).toFixed(1) + " MB";
};

/** Apply the same limits to files picked, dropped, or supplied to an import dialog. Without `locale` the messages follow the page's language. */
export function validateFiles(incoming: File[], { accept, multiple = true, maxSizeMB, labels, locale, files = [], maxFiles, maxTotalMB, fileKey }: FileUploadProps & { locale?: FormatLocale }) {
  const l = { ...allLabels[formatLocale(locale)], ...labels };
  const accepted: File[] = [];
  if (!multiple && incoming.length > 1) return { accepted, error: l.tooMany };
  const types = accept?.toLowerCase().split(",").map((type) => type.trim()).filter(Boolean) ?? [];
  const wrongType: string[] = [];
  const tooBig: string[] = [];
  for (const file of incoming) {
    const mime = file.type.toLowerCase();
    const matches = (type: string) => {
      if (type.startsWith(".")) return file.name.toLowerCase().endsWith(type);
      if (type.endsWith("/*")) return mime.startsWith(type.slice(0, -1));
      return mime === type;
    };
    if (types.length && !types.some(matches)) wrongType.push(file.name);
    else if (maxSizeMB !== undefined && file.size > maxSizeMB * 1024 * 1024) tooBig.push(file.name);
    else accepted.push(file);
  }
  const errors = [];
  const previous = multiple ? files : [];
  const seen = new Set(fileKey ? previous.map(fileKey) : []);
  let total = previous.reduce((sum, file) => sum + file.size, 0);
  const added: File[] = [];
  for (const file of accepted) {
    const key = fileKey?.(file);
    if (key !== undefined && seen.has(key)) errors.push(l.duplicate);
    else if (maxFiles !== undefined && previous.length + added.length >= maxFiles) errors.push(l.count(maxFiles));
    else if (maxTotalMB !== undefined && total + file.size > maxTotalMB * 1024 * 1024) errors.push(l.total(maxTotalMB));
    else {
      if (key !== undefined) seen.add(key);
      total += file.size;
      added.push(file);
    }
  }
  if (wrongType.length && accept) errors.push(l.wrongType(wrongType.join(", "), accept));
  if (tooBig.length && maxSizeMB !== undefined) errors.push(l.tooBig(tooBig.join(", "), maxSizeMB));
  return { accepted: added, error: [...new Set(errors)].join(" ") || undefined };
}

export function FileUpload({ accept, multiple = true, maxSizeMB, maxFiles, maxTotalMB, fileKey, files: controlled, renderFile, onFilesChange, onFilesDelta, defaultFiles, name, required, autoFocus, disabled, labels, className }: FileUploadProps) {
  const l = useLabels(allLabels, labels);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const zoneRef = React.useRef<HTMLButtonElement>(null);
  const removeRefs = React.useRef<(HTMLButtonElement | null)[]>([]);
  // Index of the remove button to focus once the list re-renders; -1 means the drop zone.
  const refocus = React.useRef<number>(undefined);
  const [inner, setInner] = React.useState<File[]>(() => (multiple ? defaultFiles : defaultFiles?.slice(0, 1)) ?? []);
  const files = controlled ?? inner;
  const setFiles = (next: File[], reason: "add" | "remove" | "reset") => {
    if (onFilesDelta) {
      const previous = new Set(files), current = new Set(next);
      onFilesDelta({ reason, files: next, added: next.filter(f => !previous.has(f)), removed: files.filter(f => !current.has(f)) });
    }
    if (!controlled) setInner(next);
  };
  const [dragging, setDragging] = React.useState(false);
  const [error, setError] = React.useState<string | undefined>();

  // The picker is emptied after each pick, so a second input carries the files to the form.
  const valueRef = React.useRef<HTMLInputElement>(null);
  React.useEffect(() => {
    if (!valueRef.current) return;
    const transfer = new DataTransfer();
    for (const file of files) transfer.items.add(file);
    valueRef.current.files = transfer.files;
  }, [files, name]);
  useFormReset(zoneRef, () => {
    const reset = (multiple ? defaultFiles : defaultFiles?.slice(0, 1)) ?? [];
    setFiles(reset, "reset");
    if (controlled) onFilesChange?.(reset);
    setError(undefined);
  });

  // The input also reports a disabled fieldset, which this component is not told about.
  const locked = () => !!inputRef.current?.matches(":disabled");
  const add = (list: FileList | null) => {
    if (!list?.length || locked()) return;
    const { accepted, error } = validateFiles(Array.from(list), { accept, multiple, maxSizeMB, labels: l, maxFiles, maxTotalMB, fileKey, files });
    setError(error);
    if (!accepted.length) return;
    const next = multiple ? [...files, ...accepted] : accepted;
    setFiles(next, "add");
    onFilesChange?.(next);
  };
  const remove = (index: number) => {
    const next = files.filter((_, i) => i !== index);
    setError(undefined);
    setFiles(next, "remove");
    onFilesChange?.(next);
    // The pressed button is gone: move focus to the file that took its place, the one before it, or the drop zone.
    refocus.current = next.length ? Math.min(index, next.length - 1) : -1;
  };
  React.useEffect(() => {
    if (refocus.current === undefined) return;
    (removeRefs.current[refocus.current] ?? zoneRef.current)?.focus();
    refocus.current = undefined;
  }, [files]);

  return (
    <div data-slot="file-upload" className={cn("flex w-full min-w-0 flex-col gap-sm wrap-anywhere", className)}>
      {/* The drop target is outside the button: a disabled button gets no drag events, and the browser would open the dropped file. */}
      <div
        className="flex flex-col has-disabled:cursor-not-allowed"
        onDragOver={(e) => {
          e.preventDefault();
          if (locked()) e.dataTransfer.dropEffect = "none";
          else setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          add(e.dataTransfer.files);
        }}
      >
        <FormValue value={files.map((file) => file.name).join(", ")} required={required} disabled={disabled} onFocus={() => zoneRef.current?.focus()} />
        <button
          ref={zoneRef}
          type="button"
          role="button" // Callers find the zone by this attribute.
          autoFocus={autoFocus}
          disabled={disabled}
          data-dragging={dragging ? "" : undefined}
          onClick={() => inputRef.current?.click()}
          className="group/zone flex flex-col items-center justify-center gap-2xs rounded-lg border border-dashed border-line-strong bg-surface-subtle px-md py-xl text-center text-body-sm text-fg-subtle transition-colors hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus data-dragging:border-primary data-dragging:bg-primary-subtle disabled:pointer-events-none disabled:bg-surface-muted disabled:text-fg-disabled"
        >
          <span className="font-medium text-fg group-disabled/zone:text-fg-disabled">{l.prompt}</span>
          <span>{(accept || l.anyType) + (maxSizeMB !== undefined ? " · " + l.maxSize(maxSizeMB) : "")}</span>
        </button>
        <input ref={inputRef} type="file" disabled={disabled} accept={accept} multiple={multiple} hidden onChange={(e) => {
          add(e.currentTarget.files);
          e.currentTarget.value = ""; // Picking the same file again must also fire change.
        }} />
        {name && <input ref={valueRef} type="file" name={name} disabled={disabled} multiple hidden />}
      </div>
      {error && (
        <p role="alert" className="text-label-sm text-danger-fg">
          {error}
        </p>
      )}
      {files.length > 0 && (
        <ul className="flex flex-col gap-2xs">
          {files.map((f, i) => (
            <li key={f.name + f.size + "-" + i} className="flex flex-wrap items-center justify-between gap-sm rounded-md border border-line px-sm py-xs text-body-sm">
              {renderFile ? renderFile(f, i) : <span className="min-w-0 wrap-anywhere text-fg">{f.name}</span>}
              <span className="ml-auto flex max-w-full items-center gap-xs text-fg-subtle">
                {!renderFile && formatSize(f.size)}
                <button
                  ref={(el) => {
                    removeRefs.current[i] = el;
                  }}
                  type="button"
                  disabled={disabled}
                  className="flex size-control-sm shrink-0 items-center justify-center rounded-sm text-fg-subtle hover:text-fg disabled:pointer-events-none disabled:text-fg-disabled focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                  aria-label={l.remove(f.name)}
                  onClick={() => remove(i)}
                >
                  <PotteryIcon name="close" glyph={X} size="sm" />
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
