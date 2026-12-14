import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { VStack } from "@/components/ui/stack";

export interface DetailLoadingProps {
  /** The page's real sections: their headings, and how many fields each has. */
  sections: { title: string; fields: number }[];
  /** What a screen reader hears while the record loads: "Loading member". */
  status: string;
}

/**
 * The page's shape while the record loads: the real section headings over Skeleton terms and values, so
 * nothing moves when the record arrives. No actions yet: nothing can be moved on before it is seen.
 */
export function DetailLoading({ sections, status }: DetailLoadingProps) {
  return (
    <VStack gap="lg" aria-busy="true">
      <span role="status" className="sr-only">
        {status}
      </span>
      {sections.map((section) => (
        <Card variant="flat" key={section.title}>
          <CardHeader>
            <CardTitle headingLevel={2}>{section.title}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 gap-x-xl gap-y-md md:grid-cols-2">
              {Array.from({ length: section.fields }, (_, i) => (
                <VStack key={i} gap="2xs">
                  <Skeleton className="h-(--spacing-sm) w-1/3" />
                  <Skeleton className="h-(--spacing-md) w-2/3" />
                </VStack>
              ))}
            </div>
          </CardContent>
        </Card>
      ))}
    </VStack>
  );
}
