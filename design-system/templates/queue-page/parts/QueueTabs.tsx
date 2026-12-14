import type * as React from "react";
import { formatStatValue } from "@/components/ui/stat";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/ui/tabs";

export interface QueueTabsProps {
  /** The tab list's name for screen readers: "Request stages". */
  label: string;
  /** The stages, in the order a row moves through them. */
  stages: { value: string; label: string }[];
  /** How many rows of each stage match the search. Left out while they load: the tabs show their names alone. */
  counts?: Record<string, number>;
  value: string;
  onValueChange: (value: string) => void;
  panelRef?: React.Ref<HTMLDivElement>;
  /** The open stage's rows, and every state in their place. */
  children: React.ReactNode;
}

/**
 * A tab per stage, each with how many rows wait in it, so people see where work piles up before they open it.
 * The counts follow the search panel, so they always add up to what the search found. The open tab's panel
 * holds the list; the tab row scrolls sideways on a narrow screen instead of wrapping.
 */
export function QueueTabs({ label, stages, counts, value, onValueChange, panelRef, children }: QueueTabsProps) {
  return (
    <Tabs value={value} onValueChange={(next) => onValueChange(String(next))}>
      <TabsList aria-label={label} className="overflow-x-auto">
        {stages.map((stage) => (
          <TabsTab key={stage.value} value={stage.value} className="shrink-0 whitespace-nowrap">
            {stage.label}
            {counts && <span className="ms-2xs tabular-nums text-fg-subtle"> {formatStatValue(counts[stage.value] ?? 0)}</span>}
          </TabsTab>
        ))}
      </TabsList>
      <TabsPanel ref={panelRef} value={value}>{children}</TabsPanel>
    </Tabs>
  );
}
