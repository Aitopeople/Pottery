import { CopyButton } from "@/components/ui/copy-button";
import * as React from "react";
import { useLabels } from "@/components/ui/pottery-provider";
import { cn } from "@/lib/utils";

const defaultLabels = {
  copy: "Copy", expand: "Show more", collapse: "Show less",
  copied: "Copied",
  copyFailed: "Couldn't copy",
  /** Header text when no `language` is given. */
  noLanguage: "code",
  /** Name of the code area when it scrolls sideways and takes focus. */
  region: (language?: string) => (language ? `${language} code` : "Code"),
};
const koreanLabels: typeof defaultLabels = {
  copy: "복사", expand: "더 보기", collapse: "접기",
  copied: "복사됨",
  copyFailed: "복사하지 못했어요",
  noLanguage: "코드",
  region: (language) => (language ? `${language} 코드` : "코드"),
};
const allLabels = { en: defaultLabels, ko: koreanLabels };

export interface CodeBlockProps {
  code: string;
  copyText?: string;
  hideCopy?: boolean;
  wrap?: boolean;
  collapsedLines?: number;
  language?: string;
  /** Built-in text, in the current language. Pass only the entries to change. */
  labels?: Partial<typeof defaultLabels>;
  /** Focus the copy button on mount. */
  autoFocus?: boolean;
  className?: string;
}

export function CodeBlock({ code, copyText, hideCopy, wrap, collapsedLines, language, labels, autoFocus, className }: CodeBlockProps) {
  const l = useLabels(allLabels, labels);
  const [open, setOpen] = React.useState(false);
  const lines = collapsedLines && collapsedLines > 0 ? code.split("\n") : undefined;
  const canExpand = lines && collapsedLines && lines.length > collapsedLines;
  const shown = canExpand && !open ? lines.slice(0, collapsedLines).join("\n") : code;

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
  }, [shown, wrap]);

  return (
    <figure data-slot="code-block" className={cn("overflow-hidden rounded-md border border-line bg-surface-subtle", className)}>
      <figcaption className="flex items-center justify-between border-b border-line px-sm py-2xs text-label-sm text-fg-subtle">
        <span>{language ?? l.noLanguage}</span>
        {!hideCopy && <CopyButton value={copyText ?? code} labels={l} autoFocus={autoFocus} />}
      </figcaption>
      <pre
        ref={preRef}
        tabIndex={scrollable ? 0 : undefined}
        role={scrollable ? "region" : undefined}
        aria-label={scrollable ? l.region(language) : undefined}
        className={cn(wrap && "whitespace-pre-wrap wrap-anywhere", "overflow-x-auto p-sm text-body-sm outline-hidden focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-focus")}
      >
        <code className="font-mono">{shown}</code>
      </pre>
      {canExpand && <button type="button" className="px-sm py-xs text-label-sm" aria-expanded={open} onClick={()=>setOpen(!open)}>{open ? l.collapse : l.expand}</button>}
    </figure>
  );
}
