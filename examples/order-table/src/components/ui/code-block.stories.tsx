import { CodeBlock } from "@/components/ui/code-block";

export default {
  title: "AI/Code Block",
  component: CodeBlock,
  args: { language: "bash", code: "pnpm pottery add button table\npnpm pottery check", className: "max-w-[28rem]" },
};

export const Default = {};
