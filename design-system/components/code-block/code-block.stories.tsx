import { CodeBlock } from "@/components/ui/code-block";
import { sample } from "@/lib/sample";

export default {
  title: "AI/Code Block",
  component: CodeBlock,
  args: { language: "bash", code: "pnpm pottery add button table\npnpm pottery check", labels: sample({ en: undefined, ko: { copy: "복사", copied: "복사됨", copyFailed: "복사 실패", region: (language?: string) => (language ? `${language} 코드` : "코드") } }), className: "max-w-[28rem]" },
};

export const Default = {};

export const FocusVisible = { args: { autoFocus: true } };

/** A line wider than the block: the code area scrolls sideways and takes focus in a browser. */
export const LongLine = {
  args: { code: "pnpm pottery add button table pagination select date-picker toast command code-block --overwrite --registry ./design-system/registry" },
};

export const Folded = { render: () => <CodeBlock language="sh" collapsedLines={1} wrap code={"pottery add ai-label\npottery add ai-label --with explanation"} /> };
