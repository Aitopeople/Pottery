import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { VStack } from "@/components/ui/stack";
import { Timeline, TimelineItem } from "@/components/ui/timeline";
import { ListError } from "../../list-page/parts/ListError";
import type { DetailEvent } from "./types";

export interface ActivityTimelineProps {
  title: string;
  /** Said when nothing has happened yet. */
  empty: string;
  events: DetailEvent[];
  /** The history loads on its own, so it can be on its way or fail while the record shows. */
  status?: "ready" | "loading" | "error";
  /** What a screen reader hears while it loads, and what failed: built from the title by the page. */
  loadingText: string;
  errorText: { title: string; description: string };
  onRetry: () => void;
}

/**
 * What happened to the record, newest first: who did what, and when. Last on the page, as it explains the
 * state rather than states it. It loads on its own; when it fails, the rest of the page stays and only this
 * card says so, with Try again.
 */
export function ActivityTimeline({ title, empty, events, status = "ready", loadingText, errorText, onRetry }: ActivityTimelineProps) {
  return (
    <Card variant="flat">
      <CardHeader>
        <CardTitle headingLevel={2}>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        {status === "loading" ? (
          <VStack gap="md" aria-busy="true">
            <span role="status" className="sr-only">
              {loadingText}
            </span>
            {Array.from({ length: 3 }, (_, i) => (
              <VStack key={i} gap="2xs">
                <Skeleton className="h-(--spacing-sm) w-1/4" />
                <Skeleton className="h-(--spacing-sm) w-3/4" />
              </VStack>
            ))}
          </VStack>
        ) : status === "error" ? (
          <ListError title={errorText.title} description={errorText.description} onRetry={onRetry} />
        ) : (
          <Timeline label={title} empty={empty}>
            {events.map((event) => (
              <TimelineItem key={event.id} time={event.time} actor={event.actor}>
                {event.text}
              </TimelineItem>
            ))}
          </Timeline>
        )}
      </CardContent>
    </Card>
  );
}
