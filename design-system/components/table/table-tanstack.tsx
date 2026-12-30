import * as React from "react";
import { FlexRender, type ReactTable, type RowData, type TableFeatures, type StockFeatures } from "@tanstack/react-table";
import { useLabels } from "@/components/ui/pottery-provider";
import { Disclosure, SortIcon } from "./table-icons";
import { TableRoot, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./table-parts";
import { cn } from "@/lib/utils";
import { AllRows, DetailPanel, useContainer, useFeatureState, useRowRetention } from "./table-presentation";
import { allLabels, type Presentation, type TableColumn } from "./table-view";
import type { TableMarkupProps } from "./table-parts";
import type { TableBinding } from "./table";

export { tableFeatures, useTable } from "@tanstack/react-table";

const arrows: Record<string, "up" | "down" | "left" | "right" | undefined> = {
  ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right",
};

export interface EnginePresentation<T> extends Presentation<T> {
  /** Use resolved TanStack column IDs, independent of display order or visibility. */
  columns?: Record<string, Pick<TableColumn<T>, "edit" | "align" | "label" | "control" | "overflowMode" | "className">>;
}

export function tanStackModel<F extends TableFeatures, T extends RowData, S>(
  table: ReactTable<F, T, S>,
): TableBinding<ReactTable<F, T, S>>;
export function tanStackModel<F extends TableFeatures, T extends RowData, S>(
  table: ReactTable<F, T, S>, options: EnginePresentation<NoInfer<T>>,
): TableBinding<ReactTable<F, T, S>, true>;
export function tanStackModel<F extends TableFeatures, T extends RowData, S>(
  table: ReactTable<F, T, S>, options?: EnginePresentation<T>,
): TableBinding<ReactTable<F, T, S>, boolean> {
  return {
    automatic: !!options,
    render: (root, children) => children
      ? <TableRoot {...root}>{children(table)}</TableRoot>
      : <EngineRows table={table} root={root} options={options ?? {}} />,
  };
}

// A full-width detail interrupts a vertical span. Resume at the next record
// without mutating TanStack's cached span index.
function splitRuns(source: Int32Array, breaks: number[]) {
  if (!breaks.length) return source;
  const spans = source.slice();
  for (const end of breaks) {
    if (spans[end + 1] !== 0) continue;
    let start = end;
    while (start > 0 && spans[start] === 0) start--;
    const size = end - start + 1;
    spans[end + 1] = spans[start]! - size;
    spans[start] = size;
  }
  return spans;
}

function EngineRows<F extends TableFeatures, T extends RowData, S>({ table, root, options }: {
  table: ReactTable<F, T, S>; root: Omit<TableMarkupProps, "children">; options: EnginePresentation<T>;
}) {
  // Only the default renderer probes optional stock methods. v9 installs
  // them on the prototypes of registered features, so guard every probe.
  const live = table as unknown as ReactTable<StockFeatures, T, S>;
  const labels = useLabels(allLabels, options.labels);
  const { details, expansion, classNames, feedback } = options;
  const { loading, Skeleton } = feedback ?? {};
  const Editor = options.editing?.Editor;
  const uid = React.useId();
  const state = expansion?.state;
  const [internal, setInternal] = useFeatureState<string[]>(expansion, []);
  const expanded = state?.value ?? internal;
  const open = new Set(expanded);
  const toggle = (id: string) => {
    const next = open.has(id) ? expanded.filter(key => key !== id) : [...expanded, id];
    if (state?.value === undefined) setInternal(next);
    state?.onChange?.(next);
  };
  const headers = live.getHeaderGroups();
  // The last header group is in visible, pinned display order even if
  // columnVisibilityFeature was omitted.
  const leaves = headers.at(-1)?.headers.map(header => header.column) ?? [];
  const sized = !!live.options.features.columnSizingFeature;
  const body = React.useRef<HTMLTableSectionElement>(null);
  const windowed = !!options.virtualRows && root.maxHeight != null && root.maxHeight !== "none";
  const fitDetail = details?.layout === "viewport";
  const Window = options.virtualRows?.Window ?? AllRows;
  const { ref, available, headerHeight } = useContainer(!!live.options.features.columnPinningFeature || fitDetail || windowed, windowed, root.ref, Window);
  const { drafts, editing, focused, setFocused, trackDraft } = useRowRetention();
  const pinned = leaves.reduce((sum, c) => sum + (c.getIsPinned?.() ? c.getSize?.() ?? 0 : 0), 0);
  const placement = (column: typeof leaves[number]) => {
    const sticky = column.getIsPinned?.();
    if (!sticky || !sized || pinned + 128 > available) return;
    return { sticky, stickyOffset: sticky === "start" ? column.getStart("start") : column.getAfter("end") };
  };
  const top = live.getTopRows?.() ?? [];
  const bottom = live.getBottomRows?.() ?? [];
  const center = live.getCenterRows?.() ?? live.getRowModel().rows;
  const rows = top.length || bottom.length ? [...top, ...center, ...bottom] : center;
  const canOpen = (row: typeof rows[number]) => !!details && !row.getIsGrouped?.() && expansion?.canExpand?.(row.original) !== false;
  const breaks: number[] = [];
  const panels: string[] = [];
  if (details && open.size) rows.forEach((row, i) => {
    if (open.has(row.id) && canOpen(row)) { breaks.push(i); panels.push(row.id); }
  });
  const index = live.getCellSpanIndex?.();
  const virtual = windowed && !loading && !!rows.length;
  const segment = virtual ? options.virtualRows?.segment : undefined;
  const runs = index?.rowSpans;
  const sections = React.useMemo(() => runs && segment
    ? Object.fromEntries(Object.entries(runs).map(([id, spans]) => [id, segment(spans)]))
    : runs, [runs, segment]);
  const spans = sections && breaks.length
    ? Object.fromEntries(Object.entries(sections).map(([id, runs]) => [id, splitRuns(runs, breaks)]))
    : sections;
  // Multiple pins stack at their measured heights, including wrapped cells.
  React.useLayoutEffect(() => {
    const section = body.current;
    const element = section?.parentElement as HTMLTableElement | null;
    if (!section || !element || !(top.length || bottom.length)) return;
    const start = Array.from(section.rows).filter(r => r.dataset.pin === "top");
    const end = Array.from(section.rows).filter(r => r.dataset.pin === "bottom").reverse();
    const measure = () => {
      const head = element.tHead;
      let offset = head && getComputedStyle(head).position === "sticky" ? head.offsetHeight : 0;
      const height = [...start, ...end].reduce((n, row) => n + row.offsetHeight, offset);
      const fits = height + 44 <= (element.parentElement?.clientHeight ?? 0);
      for (const set of [start, end]) {
        for (const row of set) {
          row.style.position = fits ? "sticky" : "";
          row.style[set === start ? "top" : "bottom"] = offset + "px";
          offset += row.offsetHeight;
        }
        offset = 0;
      }
    };
    const observer = new ResizeObserver(measure);
    for (const node of [element.parentElement, element.tHead, ...start, ...end]) if (node) observer.observe(node);
    measure();
    return () => {
      observer.disconnect();
      for (const row of [...start, ...end]) row.style.position = row.style.top = row.style.bottom = "";
    };
  });
  const focusTarget = React.useRef(false);
  React.useLayoutEffect(() => {
    if (focusTarget.current) body.current?.querySelector<HTMLElement>("[data-range-focus]")?.focus();
    focusTarget.current = false;
  });
  const chosen = live.getFocusedCell?.();
  const focus = chosen && rows.some(row => row.id === chosen.row.id) && leaves.includes(chosen.column)
    && !chosen.getIsCovered?.() ? chosen : undefined;
  const keep = new Set([...editing, focused, focus?.row.id]);
  keep.delete(undefined);
  const retained = virtual && (top.length || bottom.length || keep.size)
    ? rows.flatMap((row, i) => i < top.length || i >= rows.length - bottom.length || keep.has(row.id) ? [i] : []) : [];
  const width = sized ? live.getTotalSize() + (details ? 48 : 0) : undefined;
  // Without native sizing, fixed layout still needs space for readable text and editors.
  const minWidth = windowed && !sized && root.layout !== "auto"
    ? leaves.reduce((sum, col) => sum + (Editor && options.columns?.[col.id]?.edit ? 176 : 128), details ? 48 : 0)
    : undefined;
  const colSpan = Math.max(1, leaves.length + Number(!!details));
  const spacer = (height: number) => height > 0 ? (
    <tr aria-hidden="true"><td colSpan={colSpan} style={{ height, padding: 0, border: 0 }} /></tr>
  ) : null;
  return <Window active={virtual} shown={rows} container={ref} panels={panels} headerHeight={headerHeight}
    retained={retained} merges={spans && Object.values(spans)}>
    {viewport => {
      let needsTarget = !focus;
      const rendered = virtual ? viewport.items.map(item => rows[item.recordIndex]!) : rows;
      return <TableRoot {...root} ref={ref} aria-rowcount={virtual ? viewport.count + headers.length : root["aria-rowcount"]}
        aria-busy={loading || root["aria-busy"]} layout={root.layout ?? (width || windowed ? "fixed" : "auto")}
        style={width || minWidth ? { width, minWidth, ...root.style } : root.style}>
        {(sized || details) && <colgroup>
          {details && <col style={{ width: 48 }} />}
          {leaves.map(col => <col key={col.id} style={sized ? { width: col.getSize() } : undefined} />)}
        </colgroup>}
        <TableHeader>
          {headers.map(group => (
            <TableRow key={group.id}>
              {details && group === headers[0] && <TableHead rowSpan={headers.length} aria-hidden="true" data-control="" className="cn-detail-cell" />}
              {group.headers.map(header => {
                const col = header.column;
                const resize = !header.isPlaceholder && !header.subHeaders.length && col.getCanResize?.();
                const field = options.columns?.[col.id];
                const label = field?.label ?? (typeof col.columnDef.header === "string" ? col.columnDef.header : col.id);
                const direction = col.getIsSorted?.();
                const sort = typeof col.columnDef.header === "string" && col.getCanSort?.() && col.getToggleSortingHandler();
                return <TableHead key={header.id} colSpan={header.colSpan} scope={header.colSpan > 1 ? "colgroup" : "col"}
                  aria-sort={direction && col.getSortIndex() === 0 ? direction === "asc" ? "ascending" : "descending" : undefined}
                  align={field?.align} className={cn(classNames?.head, field?.className)} {...placement(col)} data-resizable={resize || undefined}>
                  {!header.isPlaceholder && (sort ? <button type="button" className={cn("cn-sort-button", classNames?.sort)} onClick={sort}>
                    {typeof col.columnDef.header === "string" ? col.columnDef.header : label}<SortIcon direction={direction || null} />
                  </button> : <FlexRender header={header} />)}
                  {resize && <span role="separator" className="cn-resize" tabIndex={0} aria-orientation="vertical"
                    aria-label={labels.resize(label)} aria-valuenow={col.getSize()}
                    aria-valuemin={col.columnDef.minSize} aria-valuemax={col.columnDef.maxSize}
                    onMouseDown={e => header.getResizeHandler(e.currentTarget.ownerDocument)(e)}
                    onTouchStart={e => header.getResizeHandler(e.currentTarget.ownerDocument)(e)}
                    onDoubleClick={() => col.resetSize()}
                    onKeyDown={e => {
                      if (e.key === "Enter") { col.resetSize(); return; }
                      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
                      e.preventDefault();
                      const delta = (e.key === "ArrowRight" ? 8 : -8) * (live.options.columnResizeDirection === "rtl" ? -1 : 1);
                      const next = Math.min(col.columnDef.maxSize ?? Infinity, Math.max(col.columnDef.minSize ?? 0, col.getSize() + delta));
                      live.setColumnSizing(prev => ({ ...prev, [col.id]: next }));
                    }} />}
                </TableHead>;
              })}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody ref={body}>
          {loading && Skeleton ? Array.from({ length: Math.max(1, feedback?.loadingRows ?? 5) }, (_, i) => (
            <TableRow key={i} data-loading="">
              {details && <TableCell data-control="" className="cn-detail-cell" />}
              {leaves.map((col, c) => <TableCell key={col.id} {...placement(col)}>
                {!i && !c && <span className="sr-only">{labels.loading}</span>}
                <div className="cn-skeleton-line"><Skeleton className="cn-skeleton" /></div>
              </TableCell>)}
            </TableRow>
          )) : !rows.length ? (
            <TableRow><TableCell colSpan={colSpan} align="center" className="cn-empty">
              <span className="cn-empty-text">{feedback?.empty ?? labels.empty}</span>
            </TableCell></TableRow>
          ) : rendered.map((row, i) => {
            const item = viewport.items[i];
            const pos = item?.recordIndex ?? i;
            const { id, original } = row;
            const expandable = canOpen(row);
            const visible = expandable && open.has(id);
            const detailId = uid + "-" + encodeURIComponent(id);
            const pin = row.getIsPinned?.();
            return <React.Fragment key={id}>
              {item && spacer(item.start - (viewport.items[i - 1]?.end ?? headerHeight))}
              <TableRow selected={row.getIsSelected?.()} className={cn(pin && "cn-pinned-row", classNames?.row)}
                data-pin={pin || undefined} highlightOnHover={options.highlightOnHover}
                ref={item ? viewport.measureElement : undefined} data-index={item?.index}
                aria-rowindex={item ? item.index + headers.length + 1 : undefined}
                onFocusCapture={item ? () => setFocused(id) : undefined} onBlurCapture={item ? () => setFocused(undefined) : undefined}>
                {details && <TableCell data-control="" align="center" className="cn-detail-cell">
                  {expandable && <Disclosure visible={visible} label={labels.details(id)} controls={detailId}
                    className={classNames?.expand} onClick={() => toggle(id)} />}
                </TableCell>}
                {leaves.map(column => {
                  const cell = row.getAllCellsByColumnId()[column.id]!;
                  const rowSpan = spans?.[column.id]?.[pos] ?? (index ? 1 : undefined);
                  const colSpan = index ? index.colSpans[pos]?.[index.columnIndexes[column.id]!] ?? 1 : undefined;
                  if (rowSpan === 0 || colSpan === 0) return null;
                  const field = options.columns?.[column.id];
                  const continuation = runs?.[column.id]?.[pos] === 0;
                  const edit = field?.edit && !continuation && !row.getIsGrouped?.() && !cell.getIsAggregated?.() ? field.edit : undefined;
                  const merged = virtual && rowSpan != null && rowSpan > 1;
                  const value = <FlexRender cell={cell} />;
                  const content = merged ? <div className="cn-merge-label"
                    style={{ "--merge-head": headerHeight + "px" } as React.CSSProperties}>{value}</div> : value;
                  const selectable = !continuation && cell.getCanSelect?.();
                  const active = selectable && (focus ? focus.id === cell.id : needsTarget);
                  if (active) needsTarget = false;
                  return <TableCell key={cell.id} {...placement(column)} rowSpan={rowSpan} colSpan={colSpan}
                    align={field?.align} overflowMode={field?.overflowMode} data-control={field?.control || undefined}
                    className={cn(merged && "cn-merged", selectable && "cn-range", classNames?.cell, field?.className)} data-range-selected={cell.getIsSelected?.() || undefined}
                    data-range-focus={active || undefined} tabIndex={selectable ? active ? 0 : -1 : undefined}
                    onMouseDown={selectable ? e => {
                      if (e.button || (e.target as Element).closest("button,input,select,a,textarea,[contenteditable]")) return;
                      cell.getSelectionStartHandler(e.currentTarget.ownerDocument)(e);
                    } : undefined}
                    onMouseEnter={selectable ? cell.getSelectionExtendHandler() : undefined}
                    onKeyDown={selectable ? e => {
                      if (e.target !== e.currentTarget) return;
                      if (e.key === " " || e.key === "Enter") {
                        e.preventDefault();
                        live.setFocusedCell(row.id, column.id);
                        return;
                      }
                      const direction = arrows[e.key];
                      if (!direction) return;
                      e.preventDefault();
                      focusTarget.current = true;
                      if (!focus) live.setFocusedCell(row.id, column.id);
                      if (e.shiftKey && live.options.enableCellRangeSelection !== false) live.extendCellSelection(direction);
                      else live.moveCellSelection(direction);
                    } : undefined}>
                    {edit && Editor ? <Editor drafts={drafts} row={original} id={id} edit={edit} labels={labels} trackDraft={virtual ? trackDraft : undefined}
                      col={{ ...field, key: column.id, header: typeof column.columnDef.header === "string" ? column.columnDef.header : column.id,
                        cell: () => content }} /> : content}
                  </TableCell>;
                })}
              </TableRow>
              {visible && details && <DetailPanel id={id} detailId={detailId} item={item} measure={viewport.measureElement}
                setFocused={setFocused} colSpan={colSpan} fitDetail={fitDetail} available={available} controls={1}
                headers={headers.length} className={classNames?.detail}>{details.render(original)}</DetailPanel>}
              {item && i === rendered.length - 1 && spacer(viewport.total + headerHeight - item.end)}
            </React.Fragment>;
          })}
        </TableBody>
      </TableRoot>;
    }}
  </Window>;
}
