import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { VStack } from "@/components/ui/stack";
import { sample } from "@/lib/sample";

export interface LoadErrorProps {
  /** What could not be loaded, as the person would say it: "Couldn't load this month's sales". */
  title: string;
  /** Loads the same filters again. */
  onRetry: () => void;
}

/**
 * Where the sections were when loading failed: what happened, what to do, and a way to try again. The
 * filters stay above it, so the person can also change what they asked for.
 */
export function LoadError({ title, onRetry }: LoadErrorProps) {
  return (
    <Alert tone="danger">
      <VStack gap="sm" align="start">
        <VStack gap="3xs">
          <AlertTitle>{title}</AlertTitle>
          <AlertDescription>
            {sample({
              en: "Check your connection and try again, or pick another period.",
              ko: "연결을 확인하고 다시 시도하거나 다른 기간을 골라 보세요.",
            })}
          </AlertDescription>
        </VStack>
        <Button variant="secondary" size="sm" onClick={onRetry}>
          {sample({ en: "Try again", ko: "다시 시도" })}
        </Button>
      </VStack>
    </Alert>
  );
}
