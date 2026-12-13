import * as React from "react";
import { cn } from "@/lib/utils";

const defaultLabels = {
  prompt: "Drop files here or click to choose",
  anyType: "Any file type",
  maxSize: (mb: number) => `Up to ${mb} MB`,
  tooBig: (names: string, mb: number) => `${names}: larger than ${mb} MB`,
  tooMany: "Choose only one file.",
  wrongType: (names: string, accept: string) => `${names}: choose a file of type ${accept}.`,
  remove: (name: string) => `Remove ${name}`,
};

export interface FileUploadProps {
  accept?: string;
  multiple?: boolean;
  maxSizeMB?: number;
  onFilesChange?: (files: File[]) => void;
  /** Files already attached when the form opens. They skip new-file checks. */
  defaultFiles?: File[];
  autoFocus?: boolean;
  /** Built-in text, English by default. Pass only the entries to change, e.g. in your product's language. */
  labels?: Partial<typeof defaultLabels>;
  className?: string;
}

const formatSize = (bytes: number) => (bytes < 1024 * 1024 ? Math.round(bytes / 1024) + " KB" : (bytes / 1024 / 1024).toFixed(1) + " MB");

/** Apply the same limits to files picked, dropped, or supplied to an import dialog. */
export function validateFiles(incoming: File[], { accept, multiple = true, maxSizeMB, labels }: FileUploadProps) {
  const l = { ...defaultLabels, ...labels };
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
  if (wrongType.length && accept) errors.push(l.wrongType(wrongType.join(", "), accept));
  if (tooBig.length && maxSizeMB !== undefined) errors.push(l.tooBig(tooBig.join(", "), maxSizeMB));
  return { accepted, error: errors.join(" ") || undefined };
}

export function FileUpload({ accept, multiple = true, maxSizeMB, onFilesChange, defaultFiles, autoFocus, labels, className }: FileUploadProps) {
  const l = { ...defaultLabels, ...labels };
  const inputRef = React.useRef<HTMLInputElement>(null);
  const zoneRef = React.useRef<HTMLDivElement>(null);
  const removeRefs = React.useRef<(HTMLButtonElement | null)[]>([]);
  // Index of the remove button to focus once the list re-renders; -1 means the drop zone.
  const [refocus, setRefocus] = React.useState<number | undefined>();
  const [files, setFiles] = React.useState<File[]>(() => (multiple ? defaultFiles : defaultFiles?.slice(0, 1)) ?? []);
  const [dragging, setDragging] = React.useState(false);
  const [error, setError] = React.useState<string | undefined>();

  const add = (list: FileList | null) => {
    if (!list?.length) return;
    const { accepted, error } = validateFiles(Array.from(list), { accept, multiple, maxSizeMB, labels });
    setError(error);
    if (!accepted.length) return;
    const next = multiple ? [...files, ...accepted] : accepted;
    setFiles(next);
    onFilesChange?.(next);
  };
  const remove = (index: number) => {
    const next = files.filter((_, i) => i !== index);
    setError(undefined);
    setFiles(next);
    onFilesChange?.(next);
    // The pressed button is gone: move focus to the file that took its place, the one before it, or the drop zone.
    setRefocus(next.length ? Math.min(index, next.length - 1) : -1);
  };
  React.useEffect(() => {
    if (refocus === undefined) return;
    (removeRefs.current[refocus] ?? zoneRef.current)?.focus();
    setRefocus(undefined);
  }, [refocus]);

  return (
    <div data-slot="file-upload" className={cn("flex w-full min-w-0 flex-col gap-sm wrap-anywhere", className)}>
      <div
        ref={zoneRef}
        role="button"
        tabIndex={0}
        autoFocus={autoFocus}
        data-dragging={dragging ? "" : undefined}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key !== "Enter" && e.key !== " ") return;
          e.preventDefault(); // Space would scroll the page
          inputRef.current?.click();
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          add(e.dataTransfer.files);
        }}
        className="flex flex-col items-center justify-center gap-2xs rounded-lg border border-dashed border-line-strong bg-surface-subtle px-md py-xl text-center text-body-sm text-fg-subtle transition-colors hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus data-dragging:border-primary data-dragging:bg-primary-subtle"
      >
        <span className="font-medium text-fg">{l.prompt}</span>
        <span>{(accept || l.anyType) + (maxSizeMB !== undefined ? " · " + l.maxSize(maxSizeMB) : "")}</span>
        <input ref={inputRef} type="file" accept={accept} multiple={multiple} hidden onChange={(e) => {
          add(e.currentTarget.files);
          e.currentTarget.value = ""; // Picking the same file again must also fire change.
        }} />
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
              <span className="min-w-0 wrap-anywhere text-fg">{f.name}</span>
              <span className="ml-auto flex max-w-full items-center gap-xs text-fg-subtle">
                {formatSize(f.size)}
                <button
                  ref={(el) => {
                    removeRefs.current[i] = el;
                  }}
                  type="button"
                  className="flex size-control-sm shrink-0 items-center justify-center rounded-sm text-fg-subtle hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                  aria-label={l.remove(f.name)}
                  onClick={() => remove(i)}
                >
                  <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.5">
                    <path d="m3 3 6 6M9 3l-6 6" strokeLinecap="round" />
                  </svg>
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
