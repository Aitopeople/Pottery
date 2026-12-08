import * as React from "react";
import { cn } from "@/lib/utils";

const defaultLabels = { copy: "Copy", copied: "Copied" };

export interface CodeBlockProps {
  code: string;
  language?: string;
  /** Built-in text, English by default. Pass only the entries to change, e.g. in your product's language. */
  labels?: Partial<typeof defaultLabels>;
  className?: string;
}

export function CodeBlock({ code, language, labels, className }: CodeBlockProps) {
  const l = { ...defaultLabels, ...labels };
  const [copied, setCopied] = React.useState(false);
  const copy = async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <figure data-slot="code-block" className={cn("overflow-hidden rounded-md border border-line bg-surface-subtle", className)}>
      <figcaption className="flex items-center justify-between border-b border-line px-sm py-2xs text-label-sm text-fg-subtle">
        <span>{language ?? "code"}</span>
        <button type="button" onClick={copy} className={"rounded-sm px-xs py-3xs hover:bg-surface-muted hover:text-fg " + "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"}>
          {copied ? l.copied : l.copy}
        </button>
      </figcaption>
      <pre className="overflow-x-auto p-sm text-body-sm">
        <code className="font-mono">{code}</code>
      </pre>
    </figure>
  );
}
