import * as React from "react";

export interface DocumentTab {
  id: string;
  disabled?: boolean;
  pinned?: boolean;
}

/** The caller can cancel by not committing the requested change. */
export function useTabDismiss(items: readonly DocumentTab[], selected: string | null,
  onRequest: (id: string, next: string | null) => void, fallback?: React.RefObject<HTMLElement | null>) {
  const elements = React.useRef(new Map<string, HTMLElement>());
  const previous = React.useRef({ items, selected });
  React.useLayoutEffect(() => {
    const { selected: prior, items: before } = previous.current;
    previous.current = { items, selected };
    if (prior != null && before.some(t => t.id === prior) && !items.some(t => t.id === prior)) {
      const target = selected == null ? fallback?.current : elements.current.get(selected);
      const active = target?.ownerDocument.activeElement;
      if (active === target?.ownerDocument.body || !active || active.hasAttribute("data-tab-dismiss"))
        target?.focus();
    }
  });
  function request(id: string) {
    const index = items.findIndex(t => t.id === id);
    if (index < 0 || items[index].disabled || items[index].pinned) return;
    const neighbors = [...items.slice(index + 1), ...items.slice(0, index).reverse()];
    onRequest(id, id === selected ? neighbors.find(t => !t.disabled)?.id ?? null : selected);
  }
  function tabProps(id: string) {
    return {
      ref(node: HTMLElement | null) {
        if (node) elements.current.set(id, node);
        else elements.current.delete(id);
      },
      onKeyDown(event: React.KeyboardEvent) {
        if (event.key === "Delete" && !event.nativeEvent.isComposing && !event.defaultPrevented) {
          event.preventDefault();
          request(id);
        }
      },
    };
  }
  return { request, tabProps };
}
