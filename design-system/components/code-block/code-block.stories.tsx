import * as React from "react";
import { CodeBlock, type CodeBlockProps } from "@/components/ui/code-block";
import { sample } from "@/lib/sample";

export default {
  title: "AI/Code Block",
  component: CodeBlock,
  args: { language: "bash", code: "pnpm pottery add button table\npnpm pottery check", labels: sample({ en: undefined, ko: { copy: "복사", copied: "복사됨", copyFailed: "복사 실패", region: (language?: string) => (language ? `${language} 코드` : "코드") } }), className: "max-w-[28rem]" },
};

export const Default = {};

/** Focuses the copy button on mount, as keyboard focus would. CodeBlock does not forward `autoFocus`. */
function FocusCopy(props: CodeBlockProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => ref.current?.querySelector("button")?.focus(), []);
  return (
    <div ref={ref}>
      <CodeBlock {...props} />
    </div>
  );
}

export const FocusVisible = { render: (args: CodeBlockProps) => <FocusCopy {...args} /> };

/** A line wider than the block: the code area scrolls sideways and takes focus in a browser. */
export const LongLine = {
  args: { code: "pnpm pottery add button table pagination select date-picker toast command code-block --overwrite --registry ./design-system/registry" },
};
