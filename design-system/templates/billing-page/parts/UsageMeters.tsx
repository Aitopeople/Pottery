import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Meter } from "@/components/ui/meter";
import { useFormat } from "@/components/ui/pottery-provider";
import type { Format } from "@/lib/format";
import { usageState, WARN_AT } from "./rules";
import type { CountWords, UsageMeasure } from "./types";
import { day, sectionTitles } from "./words";

export interface UsageMetersProps {
  /** One to four measures; the ones without a limit show their amount without a meter. */
  measures: UsageMeasure[];
}

/** An amount with its unit: "1,400 messages", "1,400건", "12 GB". */
export const amountOf = (f: Format, value: number, unit: CountWords) => f.count(value, unit).trim();

/** What the numbers mean, in a sentence: how much is left and until when, or what happens now that it is over. */
export function usageSentence(f: Format, m: UsageMeasure): string {
  const state = usageState(m);
  const until = m.resetsAt;
  if (state === "unlimited") return f.text({ en: "No limit on this plan.", ko: "이 요금제에서는 한도가 없어요." });
  const limit = m.limit ?? 0;
  if (state === "over") return f.text({ en: `Over by ${amountOf(f, m.used - limit, m.unit)}. ${m.overNote}`, ko: `${amountOf(f, m.used - limit, m.unit)} 넘었어요. ${m.overNote}` });
  if (state === "full")
    return until
      ? f.text({ en: `None left until ${day(f, until)}. ${m.overNote}`, ko: `${day(f, until)}까지 남은 양이 없어요. ${m.overNote}` })
      : f.text({ en: `None left. ${m.overNote}`, ko: `남은 양이 없어요. ${m.overNote}` });
  const left = amountOf(f, limit - m.used, m.unit);
  if (state === "near")
    return until ? f.text({ en: `${left} left until ${day(f, until)}.`, ko: `${day(f, until)}까지 ${left} 남았어요.` }) : f.text({ en: `${left} left.`, ko: `${left} 남았어요.` });
  return until ? f.text({ en: `Starts again on ${day(f, until)}.`, ko: `${day(f, until)}에 다시 시작해요.` }) : "";
}

function Measure({ m }: { m: UsageMeasure }) {
  const f = useFormat();
  const state = usageState(m);
  const sentence = usageSentence(f, m);
  const note = sentence && <p className="text-label-sm text-fg-subtle break-keep">{sentence}</p>;
  if (m.limit === undefined) {
    return (
      <div className="flex flex-col gap-2xs">
        <p className="flex flex-wrap items-baseline justify-between gap-x-sm text-body-sm">
          <span className="font-medium text-fg">{m.label}</span>
          <span className="text-fg-subtle tabular-nums">{amountOf(f, m.used, m.unit)}</span>
        </p>
        {note}
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-2xs">
      <Meter
        label={m.label}
        value={m.used}
        max={m.limit}
        warnAt={WARN_AT}
        valueLabel={(value, max) => f.text({ en: `${f.number(value)} of ${amountOf(f, max, m.unit)}`, ko: `${amountOf(f, max, m.unit)} 중 ${amountOf(f, value, m.unit)}` })}
        // At the limit the meter's "near" says there is no more: nothing is over yet.
        labels={
          state === "full"
            ? f.text({ en: { near: "At the limit", over: "Over the limit" }, ko: { near: "한도에 닿았어요", over: "한도를 넘었어요" } })
            : undefined
        }
      />
      {note}
    </div>
  );
}

/**
 * The second clause: how much of the plan is used. Each measure with a limit is a Meter with the amounts in
 * numbers (a percentage alone does not say how much is left), and near, at or past the limit it says so in
 * words beside them; under it, how much is left and until when, or what happens now that it is over. A measure
 * with no limit is its amount in words, without a meter.
 */
export function UsageMeters({ measures }: UsageMetersProps) {
  const f = useFormat();
  return (
    <Card variant="flat">
      <CardHeader>
        <CardTitle headingLevel={2}>{sectionTitles(f).usage}</CardTitle>
      </CardHeader>
      {/*
       * Meter's head keeps the label and the amounts on one line, which at 360px with text at twice its size ran
       * the amounts past the card. `cn` joins classes rather than merging them, so the list lets the head wrap
       * from outside; Meter itself should allow it (a note for the merge).
       */}
      <div className="grid grid-cols-1 gap-lg md:grid-cols-2 [&_[data-slot=meter]>div:first-child]:flex-wrap [&_[data-slot=meter]>div:first-child]:gap-x-sm">
        {measures.map((m) => (
          <Measure key={m.id} m={m} />
        ))}
      </div>
    </Card>
  );
}
