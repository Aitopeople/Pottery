import * as React from "react";

export interface ItemListProps<T> {
  items: readonly T[];
  itemKey: (item: T) => React.Key;
  children: (item: T, index: number) => React.ReactNode;
  label: string;
  className?: string;
  header?: React.ReactNode;
  sticky?: boolean;
  empty?: React.ReactNode;
  /** Fixed-height rows for read-only content. */
  windowing?: { height: number; rowHeight: number; overscan?: number };
}

/** Compose multiple named lists for groups. A list never intercepts its children's keys. */
export function ItemList<T>({ items, itemKey, children, label, className, header, sticky, empty, windowing }: ItemListProps<T>) {
  const [scroll, setOffset] = React.useState(0);
  const [focused, setFocused] = React.useState<React.Key>();
  const size = windowing && windowing.rowHeight > 0 && windowing.height > 0 ? windowing.rowHeight : 0;
  // A shorter or remounted list may never deliver a scroll event at its new origin.
  const maxOffset = size && windowing ? Math.max(0, items.length * size - windowing.height) : 0;
  const offset = Math.min(Math.max(0, scroll), maxOffset);
  if (offset !== scroll) setOffset(offset);
  if ((!size || !items.length) && focused != null) setFocused(undefined);
  const extra = Math.max(0, Math.floor(windowing?.overscan ?? 3));
  const end = size && windowing ? Math.min(items.length, Math.ceil((offset + windowing.height) / size) + extra) : items.length;
  const start = size ? Math.max(0, Math.floor(offset / size) - extra) : 0;
  const indices = Array.from({length: Math.max(0, end - start)}, (_, i) => start + i);
  if (size && focused != null) {
    const index = items.findIndex(item => itemKey(item) === focused);
    if (index >= 0 && index < start) indices.unshift(index);
    else if (index >= end) indices.push(index);
  }
  return <div className={className}>
    {header != null && <div className={sticky ? "sticky top-0 z-10 bg-surface" : undefined}>{header}</div>}
    {!items.length ? empty : <ul data-slot="item-list" aria-label={label}
      onScroll={size ? e => setOffset(e.currentTarget.scrollTop) : undefined}
      style={size ? {height:windowing?.height, overflowY:"auto", position:"relative"} : undefined}>
      {size > 0 && <li aria-hidden style={{height:items.length * size}} />}
      {indices.map(i => {
        const item = items[i], key = itemKey(item);
        return <li key={key} aria-posinset={i + 1} aria-setsize={items.length}
          onFocus={size ? () => setFocused(key) : undefined} onBlur={size ? () => setFocused(undefined) : undefined}
          style={size ? {position:"absolute", insetInline:0, top:i * size, height:size} : undefined}>{children(item, i)}</li>;
      })}
    </ul>}
  </div>;
}
