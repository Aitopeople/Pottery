import * as React from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export interface QuestionnaireProps {
  question: string;
  options: string[];
  /** Allow a free-text answer besides the options. */
  allowOther?: boolean;
  onAnswer?: (answer: string) => void;
  className?: string;
}

export function Questionnaire({ question, options, allowOther = true, onAnswer, className }: QuestionnaireProps) {
  const [answer, setAnswer] = React.useState<string | undefined>();
  const [other, setOther] = React.useState("");
  const submit = (value: string) => {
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
          <Input value={other} onChange={(e) => setOther(e.target.value)} placeholder="직접 답하기" aria-label="직접 답하기" />
          <Button type="submit" size="md" variant="ghost">
            보내기
          </Button>
        </form>
      )}
    </div>
  );
}
