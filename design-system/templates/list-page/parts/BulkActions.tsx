import type * as React from "react";
import { HStack } from "@/components/ui/stack";

export interface BulkActionsProps {
  /** How many are selected, in words: "3 orders selected". It is announced when it changes. */
  summary: string;
  /** What can be done to all of them, each a Button that says how many: "Print 3 invoices". */
  children: React.ReactNode;
}

/**
 * Appears above the table once a row is selected, and says how many. Use it only when the list has work that
 * is done to many records at once; without it, the table has no checkboxes.
 */
export function BulkActions({ summary, children }: BulkActionsProps) {
  return (
    <HStack gap="sm" wrap align="center">
      <span role="status" className="text-body-sm text-fg-subtle">
        {summary}
      </span>
      <HStack gap="xs" wrap>
        {children}
      </HStack>
    </HStack>
  );
}
