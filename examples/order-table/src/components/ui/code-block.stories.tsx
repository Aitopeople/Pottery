import { CodeBlock } from "@/components/ui/code-block";
import { sample } from "@/lib/sample";

export default {
  title: "AI/Code Block",
  component: CodeBlock,
  args: { language: "bash", code: "pnpm pottery add button table\npnpm pottery check", labels: sample({ en: undefined, ko: { copy: "복사", copied: "복사됨" } }), className: "max-w-[28rem]" },
};

export const Default = {};
