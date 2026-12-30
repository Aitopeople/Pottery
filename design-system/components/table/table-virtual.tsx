import * as React from "react";
import { defaultRangeExtractor, useVirtualizer } from "@tanstack/react-virtual";
import type { WindowProps } from "./table-view";

function VirtualWindow({ active: virtual, container: ref, shown, panels, merges, headerHeight, retained, children }: WindowProps) {
  // A panel is a separate measured <tr>. Keep both halves in the range
  // together so the disclosure's aria-controls always resolves.
  const slots = React.useMemo(() => {
    if (!virtual || !panels?.length) return;
    const rows: { key: string; recordIndex: number; panel: boolean; paired: boolean }[] = [];
    const open = new Set(panels);
    shown.forEach((row, recordIndex) => {
      const paired = open.has(row.id);
      rows.push({ key: "row:" + row.id, recordIndex, panel: false, paired });
      if (paired) rows.push({ key: "panel:" + row.id, recordIndex, panel: true, paired });
    });
    return rows;
  }, [virtual, shown, panels]);
  const count = virtual ? slots?.length ?? shown.length : 0;
  // eslint-disable-next-line react-hooks/incompatible-library -- this adapter reads the live virtualizer every render and passes plain measurements to the table
  const viewport = useVirtualizer({
    enabled: virtual,
    count,
    getScrollElement: () => ref.current?.parentElement ?? null,
    getItemKey: React.useCallback((index: number) => slots?.[index]?.key ?? "row:" + shown[index]!.id, [slots, shown]),
    estimateSize: () => 44,
    overscan: 6,
    scrollMargin: headerHeight,
    rangeExtractor: React.useCallback((range: Parameters<typeof defaultRangeExtractor>[0]) => {
      const indices = defaultRangeExtractor(range);
      if (!merges?.length && !slots && !retained.length) return indices;
      const visible = new Set(indices);
      if (retained.length) {
        if (!slots) retained.forEach(index => visible.add(index));
        else {
          const pinned = new Set(retained);
          slots.forEach((slot, index) => { if (pinned.has(slot.recordIndex)) visible.add(index); });
        }
      }
      // Keep each rendered segment whole. All columns share segment boundaries.
      // A detail panel always ends a run, so contiguous records here are contiguous slots.
      for (const index of visible) {
        const slot = slots?.[index];
        if (merges && !slot?.panel) {
          const i = slot?.recordIndex ?? index;
          for (const spans of merges) {
            if (spans[i] === 0) visible.add(index - 1);
            if (spans[i + 1] === 0) visible.add(index + 1);
          }
        }
        if (slot?.paired) visible.add(index + (slot.panel ? -1 : 1));
      }
      return [...visible].sort((a, b) => a - b);
    }, [retained, slots, merges]),
  });
  return children({
    count,
    items: virtual ? viewport.getVirtualItems().flatMap((item, i, items) => {
      const slot = slots?.[item.index];
      if (slot?.panel) return [];
      const panel = slot?.paired ? items[i + 1] : undefined;
      return [{ index: item.index, start: item.start, end: panel?.end ?? item.end,
        recordIndex: slot?.recordIndex ?? item.index, panelIndex: panel?.index }];
    }) : [],
    measureElement: viewport.measureElement,
    total: virtual ? viewport.getTotalSize() : 0,
  });
}

// Align cuts across columns so staggered spans cannot pull the entire dataset
// into the range. Copy only affected columns. The engine keeps its logical spans.
function segment(runs: Int32Array) {
  const block = 20;
  let result = runs;
  for (let i = block; i < runs.length; i += block) {
    if (runs[i] !== 0) continue;
    if (result === runs) result = runs.slice();
    let start = i - 1;
    while (start > 0 && result[start] === 0) start--;
    const head = i - start;
    result[i] = result[start]! - head;
    result[start] = head;
  }
  return result;
}

export function virtualRows() {
  return { Window: VirtualWindow, segment };
}
