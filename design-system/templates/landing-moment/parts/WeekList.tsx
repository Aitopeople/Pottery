import { Badge } from "@/components/ui/badge";
import { Container } from "@/components/ui/container";
import { Item, ItemActions, ItemContent, ItemDescription, ItemTitle } from "@/components/ui/item";
import { Heading, Text } from "@/components/ui/typography";
import type { MomentLandingContent } from "./types";

/** The same answer for the days ahead. The first row is today. */
export function WeekList({ week }: { week: NonNullable<MomentLandingContent["week"]> }) {
  return (
    <section className="bg-surface py-section">
      <Container className="grid grid-cols-1 gap-2xl md:grid-cols-2">
        <div className="flex flex-col gap-md">
          <Heading size="display-lg" className="whitespace-pre-line">{week.title}</Heading>
          <Text size="lg" tone="subtle" className="max-w-(--container-sm)">{week.text}</Text>
        </div>
        <ul>
          {week.days.map((day, i) => (
            <li key={day.id} className={i === 0 ? undefined : "mx-md border-b border-line-subtle"}>
              <Item variant={i === 0 ? "muted" : "plain"}>
                <ItemContent>
                  <ItemTitle>{day.day}</ItemTitle>
                  <ItemDescription>{day.place}</ItemDescription>
                </ItemContent>
                <ItemActions>
                  {day.tag && <Badge tone={day.tag.tone}>{day.tag.label}</Badge>}
                  <p className="text-heading-sm font-semibold tabular-nums">{day.time}</p>
                </ItemActions>
              </Item>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
