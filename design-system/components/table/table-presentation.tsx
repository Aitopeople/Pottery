import * as React from "react";
import { cn } from "@/lib/utils";
import { TableCell, TableRow } from "./table-parts";
import type { DraftEntry, WindowProps } from "./table-view";

// The first activation can happen after the table's initial render. Seed
// local state exactly once, then keep it while the feature is absent.
export function useFeatureState<V>(module: { state: { defaultValue?: V } } | undefined, fallback: V) {
  const [value, setValue] = React.useState<V | undefined>(() => module ? module.state.defaultValue ?? fallback : undefined);
  const current = value ?? module?.state.defaultValue ?? fallback;
  if (module && value === undefined) setValue(current);
  return [current, setValue] as const;
}

export function useContainer(measureWidth: boolean, measureHeader: boolean, forwarded: React.Ref<HTMLTableElement> | undefined,
  Window: React.ComponentType<WindowProps>) {
  const ref = React.useRef<HTMLTableElement>(null);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- a different window renderer replaces the underlying DOM table
  React.useImperativeHandle(forwarded, () => ref.current!, [Window]);
  const [headerHeight, setHeaderHeight] = React.useState(0);
  const [available, setAvailable] = React.useState(0);
  React.useLayoutEffect(() => {
    const container = ref.current?.parentElement;
    if (!container || !measureWidth) return;
    const header = ref.current?.tHead;
    const measure = () => {
      setAvailable(container.clientWidth);
      if (measureHeader && header) setHeaderHeight(header.offsetHeight);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(container);
    if (measureHeader && header) observer.observe(header);
    measure();
    return () => observer.disconnect();
  }, [measureWidth, measureHeader, Window]);
  return { ref, available, headerHeight };
}

export function AllRows({ children }: WindowProps) {
  return children({ count: 0, items: [], total: 0, measureElement: () => {} });
}

export function useRowRetention() {
  const [drafts] = React.useState(() => new Map<string, DraftEntry>());
  const [editing, setEditing] = React.useState<string[]>([]);
  const trackDraft = React.useCallback((id: string, open: boolean) => {
    setEditing(ids => open ? [...ids, id] : ids.filter((_, i) => i !== ids.indexOf(id)));
  }, []);
  const [focused, setFocused] = React.useState<string>();
  return { drafts, editing, focused, setFocused, trackDraft };
}

export function DetailPanel({ id, detailId, item, measure, setFocused, colSpan, fitDetail, available, controls, className, children, headers = 1 }: {
  id: string; detailId: string; item?: { panelIndex?: number }; measure: React.RefCallback<HTMLTableRowElement>;
  setFocused: (id?: string) => void; colSpan: number; fitDetail: boolean; available: number; controls: number;
  className?: string; children: React.ReactNode; headers?: number;
}) {
  return <TableRow id={detailId} className="cn-detail-panel" ref={item ? measure : undefined} data-index={item?.panelIndex}
    aria-rowindex={item?.panelIndex == null ? undefined : item.panelIndex + headers + 1}
    onFocusCapture={item ? () => setFocused(id) : undefined}
    onBlurCapture={item ? () => setFocused(undefined) : undefined}>
    <TableCell colSpan={colSpan} overflowMode="wrap" data-control={fitDetail || undefined}>
      <div className={cn("cn-detail", fitDetail && "cn-detail-viewport", className)}
        style={{
          maxWidth: fitDetail && available ? available : undefined,
          // Align to the first value. Keep room for detail text on narrow screens.
          paddingInlineStart: fitDetail
            ? `calc(var(--panel-pad) + ${Math.min(controls * 48, Math.max(0, available - 192))}px)`
            : `clamp(0px, 100% - 12rem, ${controls * 48}px)`,
        }}>
        {children}
      </div>
    </TableCell>
  </TableRow>;
}
