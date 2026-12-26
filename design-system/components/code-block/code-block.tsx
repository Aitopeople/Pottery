import * as React from "react";
import { useLabels } from "@/components/ui/pottery-provider";
import { cn } from "@/lib/utils";

const defaultLabels = {
  copy: "Copy",
  copied: "Copied",
  copyFailed: "Couldn't copy",
  /** Header text when no `language` is given. */
  noLanguage: "code",
  /** Name of the code area when it scrolls sideways and takes focus. */
  region: (language?: string) => (language ? `${language} code` : "Code"),
};
const koreanLabels: typeof defaultLabels = {
  copy: "복사",
  copied: "복사됨",
  copyFailed: "복사하지 못했어요",
  noLanguage: "코드",
  region: (language) => (language ? `${language} 코드` : "코드"),
};
const allLabels = { en: defaultLabels, ko: koreanLabels };

export interface CodeBlockProps {
  code: string;
  language?: string;
  /** Built-in text, in the current language. Pass only the entries to change. */
  labels?: Partial<typeof defaultLabels>;
  /** Focus the copy button on mount. */
  autoFocus?: boolean;
  className?: string;
}

export function CodeBlock({ code, language, labels, autoFocus, className }: CodeBlockProps) {
  const l = useLabels(allLabels, labels);
  const [result, setResult] = React.useState<"copied" | "failed" | undefined>();
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  React.useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      // Throws when the clipboard is unavailable (an insecure origin) or the browser denies it.
      await navigator.clipboard.writeText(code);
      setResult("copied");
    } catch {
      setResult("failed");
    }
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setResult(undefined), 1500);
  };

  // A <pre> that scrolls sideways takes focus, so a keyboard user can scroll it with the arrow keys.
  const preRef = React.useRef<HTMLPreElement>(null);
  const [scrollable, setScrollable] = React.useState(false);
  React.useLayoutEffect(() => {
    const pre = preRef.current;
    if (!pre) return;
    const measure = () => setScrollable(pre.scrollWidth > pre.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(pre);
    return () => observer.disconnect();
  }, [code]);

  return (
    <figure data-slot="code-block" className={cn("overflow-hidden rounded-md border border-line bg-surface-subtle", className)}>
      <figcaption className="flex items-center justify-between border-b border-line px-sm py-2xs text-label-sm text-fg-subtle">
        <span>{language ?? l.noLanguage}</span>
        <button type="button" onClick={copy} autoFocus={autoFocus} className={cn("min-h-(--spacing-lg) min-w-(--spacing-lg) rounded-sm px-xs py-3xs hover:bg-surface-muted hover:text-fg " + "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus", result === "failed" && "text-danger-fg")}>
          {result === "copied" ? l.copied : result === "failed" ? l.copyFailed : l.copy}
        </button>
      </figcaption>
      {/* Announces the result; the button's own label change is not read out while it keeps focus. */}
      <span role="status" className="sr-only">
        {result === "copied" ? l.copied : result === "failed" ? l.copyFailed : ""}
      </span>
      <pre
        ref={preRef}
        tabIndex={scrollable ? 0 : undefined}
        role={scrollable ? "region" : undefined}
        aria-label={scrollable ? l.region(language) : undefined}
        className="overflow-x-auto p-sm text-body-sm outline-hidden focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-focus"
      >
        <code className="font-mono">{code}</code>
      </pre>
    </figure>
  );
}
