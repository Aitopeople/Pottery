import * as React from "react";
import { TableRoot, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./table-parts";
import { useTableEngine } from "./table-engine";
import { allLabels, type ModelOptions, type RecordProps, type TableColumn, type TableView } from "./table-types";
import type { TableBinding } from "./table";
export type { TableColumn, TableView, TableSort, TableMatchingSelection, ModelOptions } from "./table-types";
import { useLabels, useLocale } from "@/components/ui/pottery-provider";
import { AllRows, DetailPanel, useContainer, useFeatureState, useRowRetention } from "./table-presentation";
import { cn } from "@/lib/utils";

/** Allocate remaining space by weight. A bound freezes that track before redistributing the rest. */
function tracks<T>(columns: TableColumn<T>[], available: number, widths: Record<string, number>) {
  const items = columns.map(col => {
    const min = Math.max(32, col.minWidth ?? Math.min(col.width ?? 128, 128));
    const max = Math.max(min, col.maxWidth ?? (col.resizable ? Math.max(2048, col.width ?? 0) : Infinity));
    const override = Object.hasOwn(widths, col.key) ? widths[col.key] : undefined;
    const size = Math.max(min, Math.min(max, override ?? col.width ?? min));
    const weight = override == null && col.width == null ? Math.max(0, col.flex ?? 1) : 0;
    return { min, max, size, weight };
  });
  let free = available - items.reduce((sum, item) => sum + item.size, 0);
  while (free > 0.01) {
    const open = items.filter(item => item.weight > 0 && item.size < item.max);
    if (!open.length) break;
    const total = open.reduce((sum, item) => sum + item.weight, 0);
    const unit = free / total;
    for (const item of open) {
      const grow = Math.min(item.max - item.size, unit * item.weight);
      item.size += grow;
      free -= grow;
    }
  }
  return items;
}

// Reuse inactive controls during row selection and sorting. Changing a label,
// checked value, disabled state or cell content still renders that cell.
const ValueCell = React.memo(TableCell);

type Automatic = "virtualRows" | "sizing" | "editing" | "details" | "feedback";
type Customizable<T> = ModelOptions<T> & Partial<Record<Automatic, never>>;

// No hooks in feature factories or variable-length arrays. The binding is
// pure and can be constructed in a component, a story or a server fixture.
export function tableModel<T>(options: Customizable<T>): TableBinding<TableView<T>>;
export function tableModel<T>(options: ModelOptions<T>): TableBinding<TableView<T>, true>;
export function tableModel<T>(options: ModelOptions<T>): TableBinding<TableView<T>, boolean> {
  return {
    automatic: !!(options.virtualRows || options.sizing || options.editing || options.details || options.feedback),
    render: (root, children) => <Records {...options} root={root}>{children}</Records>,
  };
}

function Records<T>(props: RecordProps<T>) {
  const { children, selection } = props;
  const selectable = !!selection;
  const loading = props.feedback?.loading;
  const locale = useLocale();
  const engine = useTableEngine(props, locale);
  const { table, shown, columns, sorting, multi, allChecked, someChecked, selectPage } = engine;
  if (children) {
    const disabled = loading || props.selection?.disabled;
    return (
      <TableRoot {...props.root} aria-busy={loading || props.root["aria-busy"]}>
        {children({
          columns,
          sorts: sorting.map(s => ({ key: s.id, direction: s.desc ? "desc" : "asc" })),
          toggleSort: key => {
            const column = table.getColumn(key);
            if (props.sorting && column?.getCanSort()) column.toggleSorting(undefined, multi);
          },
          rows: shown.map(record => ({
            id: record.id, row: record.original.item, depth: record.depth,
            selected: !!selectable && record.getIsSelected(),
            canSelect: selectable && !disabled && record.getCanSelect(),
            toggleSelected: () => { if (selectable && !disabled && record.getCanSelect()) record.toggleSelected(); },
            expanded: !!engine.expansion && record.getCanExpand() && record.getIsExpanded(),
            canExpand: !!engine.expansion && record.getCanExpand(),
            toggleExpanded: () => { if (!!engine.expansion && record.getCanExpand()) record.toggleExpanded(); },
          })),
          allSelected: allChecked, someSelected: someChecked,
          selectPage: checked => { if (!disabled && selectable) selectPage(checked); },
        })}
      </TableRoot>
    );
  }
  return <RecordLayout engine={engine} options={props} />;
}

function RecordLayout<T>({ engine, options: props }: {
  engine: ReturnType<typeof useTableEngine<T>>;
  options: RecordProps<T>;
}) {
  const { root, labels } = props;
  const selectable = !!props.selection;
  const { empty: emptyContent, loading = false, loadingRows } = props.feedback ?? {};
  const l = useLabels(allLabels, labels);
  const empty = emptyContent === undefined ? l.empty : emptyContent;
  const uid = React.useId();
  const { table, shown, ordered, columns, byKey, sorting, multi, disclosure,
    changeSelection, pageIds, selectPage, allChecked, someChecked } = engine;
  const [moving, setMoving] = React.useState<string | null>(null);
  const dragged = React.useRef<string | null>(null);
  const pendingFocus = React.useRef<HTMLButtonElement | null>(null);
  const group = (col: TableColumn<T>) => columns.filter(other => other.sticky === col.sticky);
  const move = (from: string, to: TableColumn<T>) => {
    setMoving(null);
    const peers = group(to);
    const source = peers.findIndex(col => col.key === from);
    if (source < 0 || from === to.key) return;
    const position = peers.indexOf(to);
    peers.splice(position, 0, ...peers.splice(source, 1));
    let index = 0;
    table.setColumnOrder(ordered.map(col => !col.hidden && col.sticky === to.sticky ? peers[index++]!.key : col.key));
  };
  React.useLayoutEffect(() => {
    pendingFocus.current?.focus();
    pendingFocus.current = null;
  });
  const movable = (col: TableColumn<T>) => props.ordering && props.ordering.enabled !== false && group(col).length > 1;
  const Grip = props.ordering?.Grip;
  const grip = (col: TableColumn<T>, label: string) => Grip && (
    <Grip label={l.move(label)} message={l.moving(label)} moving={moving === col.key}
      start={drag => { if (drag) dragged.current = col.key; setMoving(col.key); }}
      cancel={() => { dragged.current = null; setMoving(null); }}
      choose={() => moving === null ? setMoving(col.key) : move(moving, col)}
      move={(delta, el) => {
        const peers = group(col);
        const dest = peers[Math.max(0, Math.min(peers.length - 1, peers.indexOf(col) + delta))];
        if (!dest || dest === col) return;
        pendingFocus.current = el;
        move(col.key, dest);
      }} />
  );
  const windowed = !!props.virtualRows && root.maxHeight != null && root.maxHeight !== "none";
  const fixed = root.layout ? root.layout === "fixed" : windowed || columns.some(col =>
    col.width != null || col.minWidth != null || col.maxWidth != null || col.flex != null || col.resizable || col.sticky);
  const fitDetail = props.details?.layout === "viewport";
  const Window = props.virtualRows?.Window ?? AllRows;
  const { ref, available, headerHeight } = useContainer(fixed || fitDetail || windowed, windowed, root.ref, Window);
  const virtual = windowed && !loading && !!shown.length;
  const { drafts, editing, focused, setFocused, trackDraft } = useRowRetention();
  const retained = React.useMemo(() => {
    if (!virtual || (focused === undefined && !editing.length)) return [];
    const ids = new Set([...editing, focused]);
    return shown.flatMap((r, index) => ids.has(r.id) ? [index] : []);
  }, [shown, virtual, editing, focused]);
  const [internalWidths, setWidths] = useFeatureState<Record<string, number>>(props.sizing, {});
  const widths = props.sizing ? props.sizing.state.value ?? internalWidths : {};
  const changeWidth = (key: string, value?: number) => {
    const next = { ...widths };
    if (value === undefined) delete next[key];
    else next[key] = value;
    if (!props.sizing?.state.value) setWidths(next);
    props.sizing?.state.onChange?.(next);
  };
  const panelControl = disclosure && !props.tree;
  const controls = Number(!!selectable) + Number(panelControl);
  const treeColumn = props.tree && props.columns.find(col => !col.hidden)?.key;
  const sizes = tracks(columns, available - controls * 48, widths);
  const width = sizes.reduce((sum, item) => sum + item.size, controls * 48);
  // Keep any one unpinned track readable, including after a column resize.
  const pinned = columns.reduce((sum, col, i) => sum + (col.sticky ? sizes[i]!.size : 0), 0);
  const readable = columns.reduce((max, col, i) => col.sticky ? max : Math.max(max, sizes[i]!.size), 128);
  const pins = columns.map((col, index) => {
    if (!fixed || !col.sticky || pinned + readable > available) return;
    const offset = columns.reduce((sum, other, i) =>
      other.sticky === col.sticky && (col.sticky === "start" ? i < index : i > index)
        ? sum + sizes[i]!.size : sum, 0);
    return { sticky: col.sticky, stickyOffset: offset };
  });
  const colSpan = Math.max(1, columns.length + controls);
  const skeletonRows = Math.max(1, loadingRows ?? (windowed ? 5 : shown.length || 5));
  const spacer = (height: number) => height > 0 ? (
    <tr aria-hidden="true"><td colSpan={colSpan} style={{ height, padding: 0, border: 0 }} /></tr>
  ) : null;

  const Checkbox = props.selection?.Checkbox;
  const SelectionCell = props.selection?.Cell;
  const Disclosure = engine.expansion?.Disclosure;
  const SortIcon = props.sorting?.Icon;
  const ResizeHandle = props.sizing?.Handle;
  const EditableValue = props.editing?.Editor;
  const Skeleton = props.feedback?.Skeleton;
  return <Window active={virtual} shown={shown} container={ref} panels={virtual && props.details ? shown.filter(r => r.getCanExpand() && r.getIsExpanded()).map(r => r.id) : undefined} headerHeight={headerHeight} retained={retained}>
    {viewport => {
      const windowRows = viewport.items;
      const rendered = virtual ? windowRows.map(item => shown[item.recordIndex]!) : shown;
      return (
        <TableRoot {...root} ref={ref} aria-rowcount={virtual ? viewport.count + 1 : root["aria-rowcount"]}
          layout={fixed ? "fixed" : "auto"} style={fixed ? { ...root.style, width } : root.style}
          overflowMode={root.overflowMode ?? (fixed ? "truncate" : "wrap")} aria-busy={loading || root["aria-busy"]}>
          {fixed && (
            <colgroup>
              {selectable && <col style={{ width: 48 }} />}
              {panelControl && <col style={{ width: 48 }} />}
              {columns.map((col, i) => <col key={col.key} style={{ width: sizes[i]!.size }} />)}
            </colgroup>
          )}
          <TableHeader>
            <TableRow>
              {Checkbox && (
                <TableHead data-control="" align="center" className="cn-select-cell">
                  <div className="cn-select-control">
                    <Checkbox
                      aria-label={props.selection?.matching?.queryKey !== undefined ? l.selectPage : l.selectAll}
                      checked={allChecked}
                      indeterminate={someChecked}
                      disabled={loading || !pageIds.length || props.selection?.disabled}
                      onCheckedChange={selectPage}
                    />
                  </div>
                </TableHead>
              )}
              {panelControl && <TableHead aria-hidden="true" data-control="" align="center" className="cn-detail-cell" />}
              {columns.map((col, i) => {
                const label = col.label ?? (typeof col.header === "string" ? col.header : col.key);
                const engine = table.getColumn(col.key)!;
                const rank = SortIcon ? engine.getSortIndex() : -1;
                const direction = SortIcon && engine.getIsSorted() || null;
                return (
                  <TableHead
                    key={col.key}
                    data-control={col.control || undefined}
                    align={col.align}
                    {...pins[i]}
                    onDragOver={e => {
                      if (dragged.current !== null && byKey.get(dragged.current)?.sticky === col.sticky) e.preventDefault();
                    }}
                    onDrop={e => {
                      if (dragged.current === null) return;
                      e.preventDefault();
                      move(dragged.current, col);
                      dragged.current = null;
                    }}
                    aria-sort={col.sortable && rank === 0 && direction ? (direction === "asc" ? "ascending" : "descending") : undefined}
                    data-resizable={fixed && !!ResizeHandle && col.resizable || undefined}
                    className={cn((col.align === "right" || col.align === "end") && "cn-numeric", props.classNames?.head, col.className)}
                  >
                    {movable(col) && grip(col, label)}
                    {SortIcon && props.sorting?.enabled !== false && col.sortable ? (
                      <button
                        type="button"
                        data-slot="table-sort"
                        className={cn("cn-sort-button", (col.align === "right" || col.align === "end") && "cn-sort-button-right", props.classNames?.sort)}
                        onClick={() => engine.toggleSorting(undefined, multi)}
                      >
                        {col.header}
                        <SortIcon direction={direction} />
                        {direction && sorting.length > 1 && <>
                          <span aria-hidden>{rank + 1}</span>
                          <span className="sr-only">{l.priority(rank + 1, direction === "desc")}</span>
                        </>}
                      </button>
                    ) : (
                      col.header
                    )}
                    {fixed && ResizeHandle && col.resizable && (
                      <ResizeHandle track={sizes[i]!} label={l.resize(label)}
                        change={value => changeWidth(col.key, value)} />
                    )}
                  </TableHead>
                );
              })}
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading && Skeleton ? (
              Array.from({ length: skeletonRows }, (_, i) => (
                <TableRow key={`loading-${i}`} data-loading="">
                  {selectable && (
                    <TableCell data-control="" align="center" className="cn-select-cell">
                      <Skeleton className="cn-skeleton-check" />
                    </TableCell>
                  )}
                  {panelControl && <TableCell data-control="" align="center" className="cn-detail-cell" />}
                  {columns.map((col, c) => (
                    <TableCell key={col.key} data-control={col.control || undefined} {...pins[c]} align={col.align} className={col.className}>
                      {i === 0 && c === 0 && <span className="sr-only">{l.loading}</span>}
                      <div className="cn-skeleton-line">
                        <Skeleton className={cn("cn-skeleton", col.align === "right" && "cn-skeleton-right", col.align === "end" && "ms-auto")} />
                      </div>
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : shown.length === 0 ? (
              <TableRow>
                <TableCell colSpan={colSpan} align="center" className="cn-empty">
                  <span className="cn-empty-text">{empty}</span>
                </TableCell>
              </TableRow>
            ) : (
              rendered.map((record, index) => {
                const item = windowRows[index];
                const gap = item ? item.start - (windowRows[index - 1]?.end ?? headerHeight) : 0;
                const { id, original: { item: row } } = record;
                const isSelected = !!selectable && record.getIsSelected();
                const expandable = disclosure && record.getCanExpand();
                const visible = expandable && record.getIsExpanded();
                const detailId = uid + "-" + encodeURIComponent(id);
                const toggle = expandable && Disclosure && (
                  <Disclosure tree={!!props.tree} visible={visible} label={l.details(id)} controls={props.details ? detailId : undefined}
                    className={props.classNames?.expand} onClick={() => record.toggleExpanded()} />
                );
                return (
                  <React.Fragment key={id}>
                    {spacer(gap)}
                    <TableRow ref={item ? viewport.measureElement : undefined} data-index={item?.index}
                      aria-rowindex={item ? item.index + 2 : undefined}
                      onFocusCapture={item ? () => setFocused(id) : undefined}
                      onBlurCapture={item ? () => setFocused(undefined) : undefined}
                      className={props.classNames?.row} selected={isSelected} highlightOnHover={props.highlightOnHover}>
                      {SelectionCell && (
                        <SelectionCell id={id} label={l.selectRow(id)} checked={isSelected}
                          disabled={props.selection?.disabled || !record.getCanSelect()} change={changeSelection} />
                      )}
                      {panelControl && (
                        <TableCell data-control="" align="center" className="cn-detail-cell">{toggle}</TableCell>
                      )}
                      {columns.map((col, i) => {
                        // A plain string must reach TableCell unchanged for clipping and disclosure.
                        const value = col.edit && EditableValue ? <EditableValue drafts={drafts} row={row} id={id} col={col} edit={col.edit} labels={l} trackDraft={windowed ? trackDraft : undefined} /> : col.cell(row);
                        const content = col.key === treeColumn ? (
                          <div className="cn-tree-item" style={{ paddingInlineStart: `${record.depth}rem` }}>
                            <span className="sr-only">{l.level(record.depth + 1)} </span>
                            <span className="cn-tree-space">{toggle}</span>
                            <span className="min-w-0">{value}</span>
                          </div>
                        ) : value;
                        return <ValueCell key={col.key} data-control={col.control || undefined} {...pins[i]} overflowMode={col.overflowMode} align={col.align} className={cn((col.align === "right" || col.align === "end") && "cn-numeric", props.classNames?.cell, col.className)}>
                          {content}
                        </ValueCell>;
                      })}
                    </TableRow>
                    {visible && props.details?.render && (
                      <DetailPanel id={id} detailId={detailId} item={item} measure={viewport.measureElement} setFocused={setFocused}
                        colSpan={colSpan} fitDetail={fitDetail} available={available} controls={controls} className={props.classNames?.detail}>
                        {props.details.render(row)}
                      </DetailPanel>
                    )}
                    {item && index === rendered.length - 1 && spacer(viewport.total + headerHeight - item.end)}
                  </React.Fragment>
                );
              })
            )}
          </TableBody>
        </TableRoot>
      );
    }}
  </Window>;
}
