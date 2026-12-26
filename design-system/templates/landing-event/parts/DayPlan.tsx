import { Container } from "@/components/ui/container";
import { Heading, Text } from "@/components/ui/typography";
import type { EventLandingContent } from "./types";

/** The day in order, so people know what they are saying yes to. */
export function DayPlan({ day }: { day: NonNullable<EventLandingContent["day"]> }) {
  return (
    <section className="bg-surface-subtle py-section">
      <Container className="grid grid-cols-1 gap-2xl md:grid-cols-2">
        <div className="flex flex-col gap-md">
          <Heading size="display-lg" className="whitespace-pre-line">{day.title}</Heading>
          <Text size="lg" tone="subtle" className="max-w-(--container-sm)">{day.text}</Text>
        </div>
        <ol>
          {day.plan.map((entry) => (
            <li key={entry.time} className="grid grid-cols-[5rem_minmax(0,1fr)] gap-md border-t border-line py-lg">
              <p className="text-heading-sm font-bold tabular-nums">{entry.time}</p>
              <div className="flex flex-col gap-2xs">
                <Heading level={3} size="sm">{entry.title}</Heading>
                <Text tone="subtle">{entry.text}</Text>
              </div>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}
