import * as React from "react";
import { CodeBlock, type CodeBlockProps } from "@/components/ui/code-block";

export default {
  title: "AI/Code Block",
  component: CodeBlock,
  args: { language: "bash", code: "pnpm pottery add button table\npnpm pottery check", className: "max-w-[28rem]" },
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
