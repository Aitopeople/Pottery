import * as React from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useLabels } from "@/components/ui/pottery-provider";
import { cn } from "@/lib/utils";

const defaultLabels = { other: "Write your own answer", send: "Send" };
const koreanLabels: typeof defaultLabels = { other: "직접 답하기", send: "보내기" };
const allLabels = { en: defaultLabels, ko: koreanLabels };

export interface QuestionnaireProps {
  question: string;
  options: string[];
  /** Allow a free-text answer besides the options. */
  allowOther?: boolean;
  onAnswer?: (answer: string) => void;
  /** Start answered, e.g. when showing a past conversation. `onAnswer` is not called for it. */
  defaultAnswer?: string;
  /** Built-in text, in the current language. Pass only the entries to change. */
  labels?: Partial<typeof defaultLabels>;
  className?: string;
}

export function Questionnaire({ question, options, allowOther = true, onAnswer, defaultAnswer, labels, className }: QuestionnaireProps) {
  const l = useLabels(allLabels, labels);
  const [answer, setAnswer] = React.useState<string | undefined>(defaultAnswer);
  const [other, setOther] = React.useState("");
  const submit = (value: string) => {
    // The chosen option keeps focus, so it stays enabled; pressing it again is not a second answer.
    if (answer !== undefined) return;
    setAnswer(value);
    onAnswer?.(value);
  };
  return (
    <div data-slot="questionnaire" className={cn("flex flex-col gap-sm rounded-lg border border-line bg-surface p-md", className)}>
      <p className="text-body-sm font-medium text-fg">{question}</p>
      <div className="flex flex-wrap gap-xs" role="group" aria-label={question}>
        {options.map((o) => (
          <Button key={o} size="sm" variant={answer === o ? "primary" : "secondary"} aria-pressed={answer === o} disabled={answer !== undefined && answer !== o} onClick={() => submit(o)}>
            {o}
          </Button>
        ))}
      </div>
      {allowOther && answer === undefined && (
        <form
          className="flex gap-xs"
          onSubmit={(e) => {
            e.preventDefault();
            if (other.trim()) submit(other.trim());
          }}
        >
          <Input value={other} onChange={(e) => setOther(e.target.value)} placeholder={l.other} aria-label={l.other} />
          <Button type="submit" size="md" variant="ghost">
            {l.send}
          </Button>
        </form>
      )}
    </div>
  );
}
